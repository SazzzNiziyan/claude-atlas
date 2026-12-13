from __future__ import annotations

import os
from typing import Any

from mcp.server.mcpserver import MCPServer

from src.repository import PostgresReadOnlyRepository, ReadOnlyCatalogRepository


def create_mcp_server(repo: ReadOnlyCatalogRepository | None = None) -> MCPServer:
    """
    Create the Claude Atlas Read-Only MCP server exposing the 6 sanctioned discovery
    and learning tools. No write/mutation tools are exposed.
    """
    catalog = repo or PostgresReadOnlyRepository()
    mcp = MCPServer(
        name="claude-atlas-mcp",
        title="Claude Atlas Read-Only Directory & Learning MCP Server",
        description="Read-only tools for searching Claude Atlas verified tools, tutorials, workflows, and learning paths.",
        version="1.0.0",
    )

    @mcp.tool(description="Search published skills, plugins, MCP servers, connectors, agents, and workflows.")
    def search_tools(query: str = "", tool_type: str = "", limit: int = 10) -> dict[str, Any]:
        items = catalog.search_tools(query=query, tool_type=tool_type, limit=limit)
        return {"count": len(items), "tools": items}

    @mcp.tool(description="Get detailed metadata, compatibility matrix, and version history for a published tool by slug.")
    def get_tool_details(slug: str) -> dict[str, Any]:
        tool = catalog.get_tool_details(slug=slug)
        if not tool:
            return {"found": False, "slug": slug}
        return {"found": True, "tool": tool}

    @mcp.tool(description="Search Claude Atlas tutorials, articles, courses, and technical guides.")
    def search_tutorials(
        query: str = "", module: str = "", difficulty: str = "", limit: int = 10
    ) -> dict[str, Any]:
        items = catalog.search_tutorials(
            query=query, module=module, difficulty=difficulty, limit=limit
        )
        return {"count": len(items), "tutorials": items}

    @mcp.tool(description="Retrieve tutorial metadata and Sanity document reference by slug.")
    def get_tutorial(slug: str) -> dict[str, Any]:
        tut = catalog.get_tutorial(slug=slug)
        if not tut:
            return {"found": False, "slug": slug}
        return {"found": True, "tutorial": tut}

    @mcp.tool(description="Search published automation and creative studio workflows.")
    def search_workflows(query: str = "", limit: int = 10) -> dict[str, Any]:
        items = catalog.search_workflows(query=query, limit=limit)
        return {"count": len(items), "workflows": items}

    @mcp.tool(description="Retrieve a structured Claude Atlas learning path by slug.")
    def get_learning_path(slug: str) -> dict[str, Any]:
        path_item = catalog.get_learning_path(slug=slug)
        if not path_item:
            return {"found": False, "slug": slug}
        return {"found": True, "learning_path": path_item}

    @mcp.tool(description="Search published, human-approved YouTube learning videos.")
    def search_videos(query: str = "", difficulty: str = "", limit: int = 10) -> dict[str, Any]:
        items = catalog.search_videos(query=query, difficulty=difficulty, limit=limit)
        return {"count": len(items), "videos": items}

    @mcp.tool(description="Get curated video details, channel metadata, and availability by slug.")
    def get_video_details(slug: str) -> dict[str, Any]:
        video = catalog.get_video_details(slug=slug)
        if not video:
            return {"found": False, "slug": slug}
        return {"found": True, "video": video}

    return mcp


mcp_server = create_mcp_server()

def build_http_app(host: str, token: str | None):  # type: ignore[no-untyped-def]
    """Streamable-HTTP ASGI app, protected by bearer auth when exposed beyond loopback."""
    from src.http_auth import protect

    return protect(mcp_server.streamable_http_app(host=host), host=host, token=token)


if __name__ == "__main__":
    transport = os.getenv("MCP_TRANSPORT", "streamable-http")
    if transport == "stdio":
        mcp_server.run(transport="stdio")
    else:
        import uvicorn

        host = os.getenv("MCP_HOST", "127.0.0.1")
        port = int(os.getenv("MCP_PORT", "8001"))
        uvicorn.run(build_http_app(host, os.getenv("MCP_AUTH_TOKEN")), host=host, port=port)
