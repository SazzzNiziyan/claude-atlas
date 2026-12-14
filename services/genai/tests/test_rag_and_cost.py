from __future__ import annotations

from conftest import TEST_INTERNAL_TOKEN
from fastapi.testclient import TestClient

from app.cost.tracker import (
    SemanticCache,
    build_chat_messages,
    count_tokens,
    estimate_cost_usd,
    reduce_context_chunks,
    select_model,
)
from app.graphs.assistant_graph import build_user_assistant_graph
from app.main import app
from app.rag.chunking import chunk_document, compute_content_hash
from app.rag.pipeline import answer_with_rag
from app.rag.retriever import RetrievedChunk, reciprocal_rank_fusion, rerank_chunks


def test_chunking_and_hash_reuse():
    text = "# Intro\n\n" + ("Claude Atlas teaches MCP and RAG engineering. " * 40)
    chunks = chunk_document(text, max_tokens=120, overlap_tokens=20)
    assert len(chunks) >= 2
    assert all(c.token_count <= 130 for c in chunks)
    assert compute_content_hash("Hello   world") == compute_content_hash("Hello world")


def test_context_reduction_and_openrouter_chat_messages():
    chunks = [
        {"chunk_id": "1", "content": "Duplicate snippet about MCP."},
        {"chunk_id": "2", "content": "Duplicate snippet about MCP."},
        {"chunk_id": "3", "content": "Unique snippet about LangGraph checkpointing."},
    ]
    reduced = reduce_context_chunks(chunks, max_tokens=500)
    assert len(reduced.kept_chunks) == 2
    assert reduced.dropped_count == 1

    long_context = "Claude Code skill guidelines. " * 250
    msgs = build_chat_messages("System prompt", long_context, "User question")
    assert count_tokens(long_context) >= 1024
    assert msgs == [
        {"role": "system", "content": f"System prompt\n\n{long_context}"},
        {"role": "user", "content": "User question"},
    ]
    assert select_model("classification") != select_model("complex")
    assert estimate_cost_usd("openai/gpt-oss-120b", 1000, 200, 800) > 0


def test_hybrid_rrf_and_reranking():
    c1 = RetrievedChunk("c1", "d1", "PostgreSQL MCP Server", "pg-mcp", "tool_entry", "https://modelcontextprotocol.io", "Read-only PostgreSQL MCP server with HNSW inspection.", 12, dense_score=0.91)
    c2 = RetrievedChunk("c2", "d2", "Prompt Caching", "caching", "sanity_tutorial", "https://docs.anthropic.com", "Use ephemeral cache control.", 8, dense_score=0.70)
    fused = reciprocal_rank_fusion([c2, c1], [c1], top_n=2)
    reranked = rerank_chunks("postgresql mcp server", fused, top_k=2)
    assert reranked[0].chunk_id == "c1"


def test_assistant_rag_and_semantic_cache():
    sample_chunk = RetrievedChunk(
        chunk_id="chk_1",
        document_id="doc_1",
        title="MCP Server Guide",
        slug="mcp-from-first-principles",
        source_type="sanity_tutorial",
        source_url="https://modelcontextprotocol.io/docs",
        content="Read-only MCP servers expose search_tools and get_tutorial resources cleanly.",
        token_count=16,
    )
    cache = SemanticCache()
    calls = {"count": 0}

    def fake_llm(sys_p: str, ctx: str, q: str) -> tuple[str, int, int, int]:
        calls["count"] += 1
        return "Read-only MCP servers expose search_tools [chunk:chk_1].", 120, 25, 0

    first = answer_with_rag(
        "What does the MCP server expose?",
        rate_limit_key="u1",
        cache=cache,
        retriever_fn=lambda q: [sample_chunk],
        llm_fn=fake_llm,
    )
    assert first.citations_valid is True
    assert first.cache_hit is False
    assert calls["count"] == 1

    second = answer_with_rag(
        "what does the mcp server expose?",
        rate_limit_key="u1",
        cache=cache,
        retriever_fn=lambda q: [sample_chunk],
        llm_fn=fake_llm,
    )
    assert second.cache_hit is True
    assert second.estimated_cost_usd == 0.0
    assert calls["count"] == 1

    graph = build_user_assistant_graph(
        retriever_fn=lambda q: [sample_chunk],
        llm_fn=fake_llm,
    )
    out = graph.invoke({"query": "Discover MCP server tools", "rate_limit_key": "u2"})
    assert out["rag_response"]["intent"] == "tool_discovery"


def test_fastapi_honestly_reports_missing_credentials():
    client = TestClient(app)
    health = client.get("/health")
    assert health.status_code == 200
    providers = health.json()["providers"]
    assert providers["openrouter_configured"] is False
    assert providers["gemini_embeddings_configured"] is False

    resp = client.post(
        "/v1/assistant/query",
        json={"query": "Explain MCP tools", "rate_limit_key": "ip:203.0.113.7"},
        headers={"Authorization": f"Bearer {TEST_INTERNAL_TOKEN}"},
    )
    assert resp.status_code == 503
    assert resp.json()["detail"]["error"] == "SERVICE_NOT_CONFIGURED"


def test_assistant_endpoint_requires_internal_token():
    """The assistant spends LLM budget, so it must only be callable by the web proxy."""
    client = TestClient(app)
    payload = {"query": "Explain MCP tools", "rate_limit_key": "ip:203.0.113.7"}
    assert client.post("/v1/assistant/query", json=payload).status_code == 401
    wrong = client.post(
        "/v1/assistant/query", json=payload, headers={"Authorization": "Bearer wrong-token"}
    )
    assert wrong.status_code == 401


def test_assistant_endpoint_requires_server_computed_rate_limit_key():
    client = TestClient(app)
    resp = client.post(
        "/v1/assistant/query",
        json={"query": "Explain MCP tools"},
        headers={"Authorization": f"Bearer {TEST_INTERNAL_TOKEN}"},
    )
    assert resp.status_code == 422


def test_assistant_greeting_uses_local_fast_path_without_provider_calls():
    graph = build_user_assistant_graph(
        retriever_fn=lambda _query: (_ for _ in ()).throw(AssertionError("RAG should not run for greetings")),
        llm_fn=lambda *_args: (_ for _ in ()).throw(AssertionError("LLM should not run for greetings")),
    )
    out = graph.invoke({"query": "Hello", "rate_limit_key": "test:greeting"})
    reply = out["rag_response"]
    assert reply["intent"] == "greeting"
    assert "Hello" in reply["answer"]
    assert reply["model"] == "local-greeting"
    assert reply["citations"] == []
    assert reply["citations_valid"] is False
    assert "greeting_fast_path" in reply["guardrail_flags"]
