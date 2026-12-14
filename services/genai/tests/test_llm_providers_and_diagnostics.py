from __future__ import annotations

import json
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.config import get_settings
from app.cost.tracker import estimate_cost_usd, select_model
from app.diagnostics import (
    run_provider_diagnostics,
    verify_gemini_embeddings,
    verify_openai_compatible_provider,
)
from app.llm import (
    LLMProviderError,
    MissingLLMConfigError,
    classify_provider_exception,
    ensure_llm_configured,
    get_chat_model,
    invoke_chat,
    resolve_provider,
)
from app.main import app
from app.rag.embeddings import EmbeddingProviderError, GeminiEmbeddingProvider, get_live_embedder
from app.rag.pipeline import answer_with_rag
from app.rag.retriever import RetrievedChunk


@pytest.fixture(autouse=True)
def _reset_settings_cache():
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def test_provider_selection_and_missing_keys(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.setenv("OPENAI_MODEL", "gpt-4o-mini")
    get_settings.cache_clear()

    assert resolve_provider() == "openai"
    assert select_model("complex") == "gpt-4o-mini"
    assert estimate_cost_usd("gpt-4o-mini", input_tokens=1000, output_tokens=100) > 0

    with pytest.raises(MissingLLMConfigError, match="OPENAI_API_KEY"):
        get_chat_model(None)

    monkeypatch.setenv("OPENAI_API_KEY", "sk-test-openai-value-123456")
    get_settings.cache_clear()
    llm = get_chat_model(None)
    assert llm.model_name == "gpt-4o-mini"


def test_unsupported_provider_fails_explicitly():
    with pytest.raises(MissingLLMConfigError, match="Unsupported LLM_PROVIDER"):
        resolve_provider("unknown_provider")


def test_invoke_chat_does_not_silently_fallback_and_normalizes_errors(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    monkeypatch.setenv("OPENAI_API_KEY", "sk-test-openai-value-123456")
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-or-test-value-123456")
    get_settings.cache_clear()

    class _FakeRateLimitError(Exception):
        status_code = 429

    fake_llm = MagicMock()
    fake_llm.invoke.side_effect = _FakeRateLimitError("rate limit exceeded")

    with (
        patch("app.llm.get_chat_model", return_value=fake_llm),
        pytest.raises(LLMProviderError) as exc_info,
    ):
        invoke_chat("gpt-4o-mini", [{"role": "user", "content": "hi"}])

    assert exc_info.value.category == "rate_limited"
    assert exc_info.value.status_code == 429
    assert exc_info.value.provider == "openai"
    assert "sk-test" not in str(exc_info.value)


def test_classify_provider_exception_categories():
    class _Err(Exception):
        def __init__(self, msg: str, status_code: int | None = None):
            super().__init__(msg)
            self.status_code = status_code

    assert classify_provider_exception(_Err("bad key", 401)) == ("invalid_api_key", 401)
    assert classify_provider_exception(_Err("insufficient_quota", 402)) == ("insufficient_quota", 402)
    assert classify_provider_exception(_Err("rate limit", 429)) == ("rate_limited", 429)
    assert classify_provider_exception(_Err("model_not_found", 404)) == ("unsupported_model", 404)
    assert classify_provider_exception(_Err("upstream", 503)) == ("server_error", 503)


def test_verify_openai_compatible_provider_mocked_responses():
    # Missing key -> NOT_CONFIGURED
    res_missing = verify_openai_compatible_provider(
        provider="openai",
        api_key="",
        base_url="https://api.openai.com/v1",
        model="gpt-4o-mini",
        run_inference=False,
    )
    assert res_missing["status"] == "NOT_CONFIGURED"
    assert res_missing["error_category"] == "missing_api_key"

    # Mocked 200 /models without inference -> PARTIALLY_VERIFIED
    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = {"data": [{"id": "gpt-4o-mini"}]}

    mock_client = MagicMock()
    mock_client.__enter__.return_value = mock_client
    mock_client.__exit__.return_value = False
    mock_client.get.return_value = mock_resp

    with patch("app.diagnostics.httpx.Client", return_value=mock_client):
        partial = verify_openai_compatible_provider(
            provider="openai",
            api_key="sk-test-secret",
            base_url="https://api.openai.com/v1",
            model="gpt-4o-mini",
            run_inference=False,
        )
        assert partial["status"] == "PARTIALLY_VERIFIED"
        assert partial["model_listed"] is True
        assert partial["inference_verified"] is False
        assert "sk-test-secret" not in json.dumps(partial)

        # With run_inference=True and mocked invoke_chat -> VERIFIED
        with patch("app.diagnostics.invoke_chat", return_value=MagicMock(content="OK")):
            verified = verify_openai_compatible_provider(
                provider="openai",
                api_key="sk-test-secret",
                base_url="https://api.openai.com/v1",
                model="gpt-4o-mini",
                run_inference=True,
            )
            assert verified["status"] == "VERIFIED"
            assert verified["inference_verified"] is True


def test_health_live_ready_and_authenticated_diagnostics_endpoint(monkeypatch):
    monkeypatch.setenv("INTERNAL_SERVICE_TOKEN", "test-internal-service-token-123456")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    get_settings.cache_clear()

    client = TestClient(app)

    live = client.get("/health/live")
    assert live.status_code == 200
    assert live.json()["status"] == "ok"

    # Unauthenticated request to provider diagnostics must be rejected (401)
    unauth = client.post("/v1/diagnostics/providers", json={"run_inference": False})
    assert unauth.status_code == 401

    # Authenticated request returns sanitized NOT_CONFIGURED statuses when keys absent
    auth_resp = client.post(
        "/v1/diagnostics/providers",
        headers={"Authorization": "Bearer test-internal-service-token-123456"},
        json={"run_inference": False},
    )
    assert auth_resp.status_code == 200
    data = auth_resp.json()
    assert data["results"]["openai"]["status"] == "NOT_CONFIGURED"
    assert data["results"]["openrouter"]["status"] == "NOT_CONFIGURED"
    assert data["results"]["gemini"]["status"] == "NOT_CONFIGURED"

    # Direct run_provider_diagnostics helper check
    summary = run_provider_diagnostics(providers=["openai"], run_inference=False)
    assert summary["results"]["openai"]["status"] == "NOT_CONFIGURED"


def _sample_chunk() -> RetrievedChunk:
    return RetrievedChunk(
        chunk_id="chunk-1",
        document_id="doc-1",
        title="Claude Code Docs",
        slug="claude-code-docs",
        source_type="official_doc",
        source_url="https://code.claude.com/docs/en/overview",
        content="Claude Code is an agentic coding tool.",
        token_count=8,
    )


def test_rag_pipeline_openrouter_success_and_error_cases(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openrouter")
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    get_settings.cache_clear()

    # 1. Missing OpenRouter key fails closed in RAG pipeline
    with pytest.raises(MissingLLMConfigError, match="OPENROUTER_API_KEY"):
        answer_with_rag(
            "What is Claude Code?",
            rate_limit_key="test-rag-missing",
            retriever_fn=lambda _q: [_sample_chunk()],
            video_recommender_fn=lambda _q: [],
        )

    # 2. OpenRouter configured and working
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-or-test-key-123456")
    get_settings.cache_clear()
    fake_msg = MagicMock(
        content="Claude Code is an agentic coding tool [chunk:chunk-1].",
        usage_metadata={"input_tokens": 20, "output_tokens": 12, "input_token_details": {"cache_read": 0}},
    )
    with (
        patch("app.rag.pipeline.enforce_daily_budget", return_value=25.0),
        patch("app.rag.pipeline.invoke_chat", return_value=fake_msg),
        patch("app.rag.pipeline._record_usage_best_effort"),
    ):
        resp = answer_with_rag(
            "What is Claude Code?",
            rate_limit_key="test-rag-ok",
            retriever_fn=lambda _q: [_sample_chunk()],
            video_recommender_fn=lambda _q: [],
        )
        assert resp.citations_valid is True
        assert "Claude Code" in resp.answer

    # 3. OpenRouter auth (401), rate limit (429), and quota (402) errors normalize cleanly
    for status, expected_cat in [
        (401, "invalid_api_key"),
        (429, "rate_limited"),
        (402, "insufficient_quota"),
    ]:
        class _StatusErr(Exception):
            def __init__(self, code: int):
                super().__init__(f"status {code}")
                self.status_code = code

        fake_llm = MagicMock()
        fake_llm.invoke.side_effect = _StatusErr(status)
        with (
            patch("app.rag.pipeline.enforce_daily_budget", return_value=25.0),
            patch("app.llm.get_chat_model", return_value=fake_llm),
            pytest.raises(LLMProviderError) as exc_info,
        ):
            answer_with_rag(
                f"What is Claude Code? ({status})",
                rate_limit_key=f"test-rag-{status}",
                retriever_fn=lambda _q: [_sample_chunk()],
                video_recommender_fn=lambda _q: [],
            )
        assert exc_info.value.category == expected_cat
        assert exc_info.value.provider == "openrouter"


def test_rag_preflight_respects_selected_provider(monkeypatch):
    # Regression guard for Codex P1: selecting openai with only OPENAI_API_KEY passes preflight
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    monkeypatch.setenv("OPENAI_API_KEY", "sk-openai-test-123456")
    get_settings.cache_clear()
    assert ensure_llm_configured() == "openai"


def test_gemini_embedding_success_failure_and_dimension_guard(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "gem-test-key-123456")
    monkeypatch.setenv("EMBEDDING_DIMENSIONS", "768")
    get_settings.cache_clear()

    # 1. Success: 768-d normalized vector via diagnostics
    raw_vec = [0.5] * 768
    fake_embedder = MagicMock()
    fake_embedder.embed_query.return_value = [
        v / (sum(x * x for x in raw_vec) ** 0.5) for v in raw_vec
    ]
    with patch("app.diagnostics.get_live_embedder", return_value=fake_embedder):
        res = verify_gemini_embeddings(run_inference=True)
    assert res["status"] == "VERIFIED"
    assert res["dimensions"] == 768
    assert res["normalized"] is True

    # 2. Incorrect dimensions fail closed
    monkeypatch.setenv("EMBEDDING_DIMENSIONS", "1536")
    get_settings.cache_clear()
    with pytest.raises(Exception, match="does not match"):
        get_live_embedder()

    # 3. Gemini provider failure normalizes to EmbeddingProviderError
    monkeypatch.setenv("EMBEDDING_DIMENSIONS", "768")
    get_settings.cache_clear()
    mock_client = MagicMock()
    mock_client.models.embed_content.side_effect = RuntimeError("quota exceeded")
    provider = GeminiEmbeddingProvider(api_key="gem-test", client=mock_client)
    with pytest.raises(EmbeddingProviderError) as emb_exc:
        provider.embed_query("test")
    assert emb_exc.value.category == "insufficient_quota"


def test_gemini_diagnostics_preserves_wrapped_error_categories(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "gem-secret-key-do-not-leak")
    monkeypatch.setenv("EMBEDDING_DIMENSIONS", "768")
    get_settings.cache_clear()

    class _FakeGeminiApiError(Exception):
        def __init__(self, msg: str, code: int):
            super().__init__(msg)
            self.code = code

    # 1. HTTP 429 rate limited (wrapped via GeminiEmbeddingProvider._embed)
    mock_client_429 = MagicMock()
    mock_client_429.models.embed_content.side_effect = _FakeGeminiApiError("rate limit", 429)
    provider_429 = GeminiEmbeddingProvider(api_key="gem-secret-key-do-not-leak", client=mock_client_429)
    with patch("app.diagnostics.get_live_embedder", return_value=provider_429):
        res_429 = verify_gemini_embeddings(run_inference=True)
    assert res_429["status"] == "FAILED"
    assert res_429["error_category"] == "rate_limited"
    assert res_429["http_status"] == 429
    assert "gem-secret" not in json.dumps(res_429)

    # 2. HTTP 401 and 403 auth/permission failure
    for code in (401, 403):
        mock_client_auth = MagicMock()
        mock_client_auth.models.embed_content.side_effect = _FakeGeminiApiError("permission denied", code)
        prov = GeminiEmbeddingProvider(api_key="gem-secret-key-do-not-leak", client=mock_client_auth)
        with patch("app.diagnostics.get_live_embedder", return_value=prov):
            res_auth = verify_gemini_embeddings(run_inference=True)
        assert res_auth["status"] == "FAILED"
        assert res_auth["error_category"] == "invalid_api_key"
        assert res_auth["http_status"] == code

    # 3. HTTP 503 provider unavailable
    mock_client_503 = MagicMock()
    mock_client_503.models.embed_content.side_effect = _FakeGeminiApiError("service unavailable", 503)
    prov_503 = GeminiEmbeddingProvider(api_key="gem-secret-key-do-not-leak", client=mock_client_503)
    with patch("app.diagnostics.get_live_embedder", return_value=prov_503):
        res_503 = verify_gemini_embeddings(run_inference=True)
    assert res_503["status"] == "FAILED"
    assert res_503["error_category"] == "server_error"
    assert res_503["http_status"] == 503

    # 4. Network timeout (wrapped cause)
    class _WrappedTimeout(Exception):
        pass

    try:
        try:
            raise TimeoutError("request timed out")
        except TimeoutError as inner:
            raise _WrappedTimeout("wrapper") from inner
    except _WrappedTimeout as wrapped_exc:
        mock_client_to = MagicMock()
        mock_client_to.models.embed_content.side_effect = wrapped_exc
        prov_to = GeminiEmbeddingProvider(api_key="gem-secret-key-do-not-leak", client=mock_client_to)
        with patch("app.diagnostics.get_live_embedder", return_value=prov_to):
            res_to = verify_gemini_embeddings(run_inference=True)
        assert res_to["status"] == "FAILED"
        assert res_to["error_category"] == "network_error"

    # 5. Embedding dimension mismatch (wrong EMBEDDING_DIMENSIONS)
    monkeypatch.setenv("EMBEDDING_DIMENSIONS", "1536")
    get_settings.cache_clear()
    res_dim = verify_gemini_embeddings(run_inference=True)
    assert res_dim["status"] == "FAILED"
    assert res_dim["error_category"] == "dimension_mismatch"

    # 6. Embedding normalization failure
    monkeypatch.setenv("EMBEDDING_DIMENSIONS", "768")
    get_settings.cache_clear()
    bad_norm_embedder = MagicMock()
    bad_norm_embedder.embed_query.return_value = [1.0] * 768  # L2 norm = sqrt(768) != 1.0
    with patch("app.diagnostics.get_live_embedder", return_value=bad_norm_embedder):
        res_norm = verify_gemini_embeddings(run_inference=True)
    assert res_norm["status"] == "FAILED"
    assert res_norm["error_category"] == "normalization_failed"
    assert res_norm["normalized"] is False
