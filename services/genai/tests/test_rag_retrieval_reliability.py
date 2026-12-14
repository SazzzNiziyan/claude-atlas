from __future__ import annotations

from contextlib import contextmanager
from unittest.mock import MagicMock, patch

import pytest

from app.graphs.assistant_graph import classify_assistant_intent
from app.rag.embeddings import (
    DeterministicTestEmbedder,
    EmbeddingProviderError,
    GeminiEmbeddingProvider,
    MissingEmbeddingConfigError,
    get_live_embedder,
)
from app.rag.pipeline import answer_with_rag
from app.rag.retriever import (
    RetrievedChunk,
    build_or_tsquery,
    hybrid_retrieve_pg_with_diagnostics,
    reciprocal_rank_fusion,
)


def _row(chunk_id: str, doc_id: str, title: str, score: float, *, is_dense: bool) -> dict:
    base = {
        "chunk_id": chunk_id,
        "document_id": doc_id,
        "title": title,
        "slug": title.lower().replace(" ", "-"),
        "source_type": "official_doc",
        "source_url": "https://modelcontextprotocol.io/docs",
        "content": f"{title} content for MCP and RAG.",
        "token_count": 10,
        "metadata": {},
    }
    if is_dense:
        base["dense_score"] = score
    else:
        base["lexical_score"] = score
    return base


def test_intent_classification_allows_broad_learning_and_specific_filters():
    assert classify_assistant_intent("I want to learn MCP from beginner to advanced.") == (
        "learning_recommendation",
        None,
    )
    assert classify_assistant_intent("Find a tutorial on prompt caching") == (
        "learning_recommendation",
        "sanity_tutorial",
    )
    assert classify_assistant_intent("Show me PostgreSQL MCP server schema inspection tools.") == (
        "tool_discovery",
        "tool_entry",
    )
    assert classify_assistant_intent("Explain LangGraph state management.")[1] is None
    assert classify_assistant_intent("hello") == ("greeting", None)


def test_build_or_tsquery_handles_acronyms_stopwords_punctuation_and_empty():
    assert build_or_tsquery("I want to learn MCP from beginner to advanced.") == "learn | mcp | beginner | advanced"
    assert build_or_tsquery("MCP, RAG & LangGraph!") == "mcp | rag | langgraph"
    assert build_or_tsquery("to the and or is") == ""
    assert build_or_tsquery("   ") == ""


def test_hybrid_retrieve_broadens_filter_and_runs_or_lexical_fallback():
    embedder = DeterministicTestEmbedder()

    class _FakeCursor:
        def __init__(self):
            self.calls: list[tuple[str, dict]] = []
            self._rows: list[dict] = []

        def execute(self, sql: str, params: dict):
            self.calls.append((sql, params))
            is_dense = "1 - (dc." in sql
            has_filter = "kd.source_type = %(source_type)s" in sql
            is_or = "@@ to_tsquery('english'" in sql

            # Strict filtered pass returns 0; broadened dense returns 1; OR lexical returns 2
            if has_filter:
                self._rows = []
            elif is_dense:
                self._rows = [_row("c1", "d1", "MCP Overview", 0.91, is_dense=True)]
            elif is_or:
                self._rows = [
                    _row("c1", "d1", "MCP Overview", 0.75, is_dense=False),
                    _row("c2", "d2", "MCP Server Guide", 0.65, is_dense=False),
                ]
            else:
                self._rows = []

        def fetchall(self):
            return self._rows

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

    class _FakeConn:
        def __init__(self, cur: _FakeCursor):
            self._cur = cur

        def cursor(self):
            return self._cur

        @contextmanager
        def transaction(self):
            yield

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

    cur = _FakeCursor()
    with patch("app.rag.retriever.get_db_connection", return_value=_FakeConn(cur)):
        chunks, diag = hybrid_retrieve_pg_with_diagnostics(
            "I want to learn MCP from beginner to advanced.",
            embedder,
            top_k=6,
            source_type_filter="sanity_tutorial",
        )

    assert len(chunks) == 2
    assert diag.initial_source_filter == "sanity_tutorial"
    assert diag.broadened_source_filter is True
    assert diag.used_or_lexical_fallback is True
    assert diag.fallback_strategy == "broadened_and_or_lexical"
    assert diag.compatible_embeddings_found is True
    assert all("kd.is_approved = TRUE" in sql for sql, _ in cur.calls)


def test_hybrid_retrieve_returns_empty_when_all_strategies_return_zero():
    embedder = DeterministicTestEmbedder()

    class _EmptyCursor:
        def execute(self, _sql: str, _params: dict):
            pass

        def fetchall(self):
            return []

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

    class _EmptyConn:
        def cursor(self):
            return _EmptyCursor()

        @contextmanager
        def transaction(self):
            yield

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

    with patch("app.rag.retriever.get_db_connection", return_value=_EmptyConn()):
        chunks, diag = hybrid_retrieve_pg_with_diagnostics("nonexistent topic xyz", embedder)

    assert chunks == []
    assert diag.fallback_strategy == "none"
    assert diag.final_candidate_count == 0


def test_reciprocal_rank_fusion_combines_dense_and_lexical():
    dense = [RetrievedChunk("c1", "d1", "T1", "t1", "official_doc", "https://a.com", "mcp", 5, dense_score=0.9)]
    lexical = [RetrievedChunk("c2", "d2", "T2", "t2", "official_doc", "https://b.com", "rag", 5, lexical_score=0.8)]
    fused = reciprocal_rank_fusion(dense, lexical, top_n=5)
    assert {c.chunk_id for c in fused} == {"c1", "c2"}


def test_reciprocal_rank_fusion_does_not_accumulate_scores_across_repeated_calls():
    c_dense = RetrievedChunk("c1", "d1", "Dense Only", "d1", "official_doc", "https://a.com", "mcp", 5, dense_score=0.9)
    c_lex = RetrievedChunk("c2", "d2", "Lexical Match", "d2", "official_doc", "https://b.com", "mcp", 5, lexical_score=0.95)

    # 1. Initial dense-only fusion
    first = reciprocal_rank_fusion([c_dense], [], k=60, top_n=5)
    assert first[0].rrf_score == pytest.approx(1.0 / 61)
    assert c_dense.rrf_score == 0.0  # input chunk was not mutated

    # 2. Repeated fusion with OR-lexical candidate: c_dense must NOT carry over previous rrf_score
    second = reciprocal_rank_fusion([c_dense], [c_lex], k=60, top_n=5)
    scores = {c.chunk_id: c.rrf_score for c in second}
    assert scores["c1"] == pytest.approx(1.0 / 61)
    assert scores["c2"] == pytest.approx(1.0 / 61)

    # 3. Candidate appearing in both dense and lexical receives exact combined score
    c_both_lex = RetrievedChunk("c1", "d1", "Dense Only", "d1", "official_doc", "https://a.com", "mcp", 5, lexical_score=0.85)
    combined = reciprocal_rank_fusion([c_dense], [c_lex, c_both_lex], k=60, top_n=5)
    combined_scores = {c.chunk_id: c.rrf_score for c in combined}
    assert combined_scores["c1"] == pytest.approx((1.0 / 61) + (1.0 / 62))
    assert combined_scores["c2"] == pytest.approx(1.0 / 61)
    assert combined[0].chunk_id == "c1"


def test_embedding_compatibility_and_pipeline_empty_guard(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "gem-test-key-123456")
    monkeypatch.setenv("EMBEDDING_DIMENSIONS", "1536")
    from app.config import get_settings

    get_settings.cache_clear()
    with pytest.raises(MissingEmbeddingConfigError):
        get_live_embedder()

    monkeypatch.setenv("EMBEDDING_DIMENSIONS", "768")
    get_settings.cache_clear()
    mock_client = MagicMock()
    mock_client.models.embed_content.side_effect = RuntimeError("provider down")
    prov = GeminiEmbeddingProvider(api_key="gem-test", client=mock_client)
    with pytest.raises(EmbeddingProviderError):
        prov.embed_query("test")

    # Empty retrieval skips LLM call cleanly
    with patch("app.rag.pipeline.invoke_chat") as mock_llm:
        resp = answer_with_rag(
            "Explain unknown topic",
            rate_limit_key="test-empty-rag",
            retriever_fn=lambda _q: [],
            video_recommender_fn=lambda _q: [],
        )
    mock_llm.assert_not_called()
    assert resp.model == "none"
    assert resp.citations == []
