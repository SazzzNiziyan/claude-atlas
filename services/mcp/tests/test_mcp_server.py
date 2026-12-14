from __future__ import annotations

import asyncio
from typing import Any

from src.server import create_mcp_server


class InMemoryTestCatalog:
    def search_tools(self, query: str, tool_type: str = "", limit: int = 10) -> list[dict[str, Any]]:
        tools = [
            {"slug": "postgres-mcp-inspector", "name": "PostgreSQL Read-Only MCP Server", "tool_type": "mcp"},
            {"slug": "remotion-storyboard-workflow", "name": "Remotion Storyboard Workflow", "tool_type": "workflow"},
        ]
        return [
            t
            for t in tools
            if (not tool_type or t["tool_type"] == tool_type)
            and (not query or query.lower() in t["name"].lower())
        ][:limit]

    def get_tool_details(self, slug: str) -> dict[str, Any] | None:
        if slug == "postgres-mcp-inspector":
            return {"slug": slug, "name": "PostgreSQL Read-Only MCP Server", "compatibility": [{"surface": "claude_code", "status": "supported"}]}
        return None

    def search_tutorials(self, query: str, module: str = "", difficulty: str = "", limit: int = 10) -> list[dict[str, Any]]:
        return [{"slug": "mcp-from-first-principles", "title": "MCP from First Principles", "module": "development"}][:limit]

    def get_tutorial(self, slug: str) -> dict[str, Any] | None:
        return {"slug": slug, "sanity_document_id": "sanity-doc-mcp"} if slug == "mcp-from-first-principles" else None

    def search_workflows(self, query: str, limit: int = 10) -> list[dict[str, Any]]:
        return self.search_tools(query=query, tool_type="workflow", limit=limit)

    def get_learning_path(self, slug: str) -> dict[str, Any] | None:
        return {"slug": slug, "title": "Zero to Production with Claude Code"} if slug == "claude-code-production-workflows" else None

    def search_videos(self, query: str, difficulty: str = "", limit: int = 10) -> list[dict[str, Any]]:
        return [{"slug": "mastering-claude-code-in-30-minutes", "youtube_video_id": "6eBSHbLKuN0", "title": "Mastering Claude Code in 30 minutes"}][:limit]

    def get_video_details(self, slug: str) -> dict[str, Any] | None:
        return {"slug": slug, "youtube_video_id": "6eBSHbLKuN0", "channel_name": "Anthropic"} if slug == "mastering-claude-code-in-30-minutes" else None


def test_mcp_exposes_readonly_catalog_and_video_tools():
    server = create_mcp_server(InMemoryTestCatalog())

    async def _run():
        tools = await server.list_tools()
        names = {t.name for t in tools}
        assert names == {
            "search_tools",
            "get_tool_details",
            "search_tutorials",
            "get_tutorial",
            "search_workflows",
            "get_learning_path",
            "search_videos",
            "get_video_details",
        }

        res_tools = await server.call_tool("search_tools", {"query": "postgres"})
        assert "postgres-mcp-inspector" in str(res_tools)

        res_detail = await server.call_tool("get_tool_details", {"slug": "postgres-mcp-inspector"})
        assert "claude_code" in str(res_detail)

        res_tut = await server.call_tool("get_tutorial", {"slug": "mcp-from-first-principles"})
        assert "sanity-doc-mcp" in str(res_tut)

        res_wf = await server.call_tool("search_workflows", {"query": "remotion"})
        assert "remotion-storyboard-workflow" in str(res_wf)

        res_lp = await server.call_tool("get_learning_path", {"slug": "claude-code-production-workflows"})
        assert "Zero to Production" in str(res_lp)

        res_vids = await server.call_tool("search_videos", {"query": "claude code"})
        assert "6eBSHbLKuN0" in str(res_vids)

        res_vdet = await server.call_tool("get_video_details", {"slug": "mastering-claude-code-in-30-minutes"})
        assert "Anthropic" in str(res_vdet)

    asyncio.run(_run())


def test_http_transport_requires_bearer_token():
    from starlette.testclient import TestClient

    from src.http_auth import protect

    async def ok_app(scope, receive, send):  # minimal downstream ASGI app
        await send({"type": "http.response.start", "status": 200, "headers": []})
        await send({"type": "http.response.body", "body": b"ok"})

    token = "mcp-test-token-0123456789"
    client = TestClient(protect(ok_app, host="0.0.0.0", token=token))
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert client.get("/mcp").status_code == 401
    assert client.get("/mcp", headers={"Authorization": "Bearer wrong-token-0123456789"}).status_code == 401
    assert client.get("/mcp", headers={"Authorization": f"Bearer {token}"}).status_code == 200


def test_refuses_public_bind_without_token():
    import pytest

    from src.http_auth import protect

    async def ok_app(scope, receive, send):  # pragma: no cover
        pass

    for bad in (None, "", "short", "changeme"):
        with pytest.raises(RuntimeError):
            protect(ok_app, host="0.0.0.0", token=bad)
    # Loopback development use stays possible without a token.
    assert protect(ok_app, host="127.0.0.1", token=None) is ok_app


def test_repository_has_no_default_credentials(monkeypatch):
    import pytest

    from src.repository import PostgresReadOnlyRepository

    monkeypatch.delenv("DATABASE_URL", raising=False)
    repo = PostgresReadOnlyRepository()
    assert "change_me" not in repo.database_url
    with pytest.raises(RuntimeError):
        repo.search_tools("x")


def test_streamable_http_app_builds_with_auth():
    from src.server import build_http_app

    app = build_http_app("0.0.0.0", "mcp-test-token-0123456789")
    assert callable(app)
