from __future__ import annotations

import json
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.config import get_settings
from app.cost.tracker import estimate_cost_usd, select_model
from app.diagnostics import run_provider_diagnostics, verify_openai_compatible_provider
from app.llm import (
    LLMProviderError,
    MissingLLMConfigError,
    classify_provider_exception,
    get_chat_model,
    invoke_chat,
    resolve_provider,
)
from app.main import app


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
