from __future__ import annotations

from conftest import TEST_INTERNAL_TOKEN
from fastapi.testclient import TestClient
from langgraph.checkpoint.memory import MemorySaver

from app.evals.runner import run_reproducible_evals
from app.graphs.discovery_graph import build_discovery_graph, resume_discovery_approval
from app.main import app


def test_discovery_graph_requires_human_approval_and_never_auto_publishes():
    published_calls: list[str] = []

    def fake_fetch(_url: str):
        return {
            "name": "Atlas Vector Inspector MCP",
            "description": "A verified MCP server for inspecting pgvector indexes and PostgreSQL tables.",
        }

    def fake_publish(state):
        slug = state["prepared_listing"]["slug"]
        published_calls.append(slug)
        return slug, "doc-uuid-1"

    graph = build_discovery_graph(
        checkpointer=MemorySaver(),
        fetcher_fn=fake_fetch,
        duplicate_checker_fn=lambda slug, url: (False, None),
        publisher_fn=fake_publish,
    )

    thread_id = "test-hitl-approve"
    paused = graph.invoke(
        {
            "thread_id": thread_id,
            "query": "Atlas Vector Inspector MCP",
            "candidate_url": "https://github.com/modelcontextprotocol/servers",
        },
        config={"configurable": {"thread_id": thread_id}},
    )
    assert "__interrupt__" in paused
    assert published_calls == []

    resumed = resume_discovery_approval(
        graph, thread_id, "approved", "admin-1", "Verified repo and evidence"
    )
    assert resumed["status"] == "completed"
    assert resumed["published_tool_slug"] == "atlas-vector-inspector-mcp"
    assert published_calls == ["atlas-vector-inspector-mcp"]


def test_discovery_graph_reject_does_not_publish():
    published_calls: list[str] = []
    graph = build_discovery_graph(
        checkpointer=MemorySaver(),
        fetcher_fn=lambda _u: {"name": "Unverified Plugin", "description": "Sufficient plugin description for verification."},
        duplicate_checker_fn=lambda slug, url: (False, None),
        publisher_fn=lambda st: published_calls.append(st["prepared_listing"]["slug"]) or ("x", None),
    )
    thread_id = "test-hitl-reject"
    graph.invoke(
        {
            "thread_id": thread_id,
            "query": "Unverified Plugin",
            "candidate_url": "https://github.com/example/plugin",
        },
        config={"configurable": {"thread_id": thread_id}},
    )
    resumed = resume_discovery_approval(graph, thread_id, "rejected", "admin-1", "Insufficient maintenance")
    assert resumed["status"] == "rejected"
    assert published_calls == []


def test_discovery_ssrf_blocks_before_research():
    graph = build_discovery_graph(checkpointer=MemorySaver(), fetcher_fn=lambda _u: {"name": "Should not run"})
    out = graph.invoke(
        {
            "thread_id": "test-ssrf-halt",
            "query": "Internal metadata",
            "candidate_url": "http://169.254.169.254/latest/meta-data/",
        },
        config={"configurable": {"thread_id": "test-ssrf-halt"}},
    )
    assert out["status"] == "failed"
    assert "SSRF" in out["error"]


def test_reproducible_evals_suite():
    results = run_reproducible_evals(persist_to_db=False)
    assert len(results) == 5
    assert all(r.passed for r in results)

    client = TestClient(app)
    unauth = client.post("/v1/evals/run?persist=false")
    assert unauth.status_code == 401

    auth = client.post(
        "/v1/evals/run?persist=false",
        headers={"Authorization": f"Bearer {TEST_INTERNAL_TOKEN}"},
    )
    assert auth.status_code == 200
    assert auth.json()["passed"] == 5
