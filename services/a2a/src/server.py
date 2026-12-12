from __future__ import annotations

import os
from collections.abc import Awaitable, Callable

import httpx
from a2a.server.agent_execution import AgentExecutor, RequestContext
from a2a.server.events import EventQueue
from a2a.server.request_handlers import DefaultRequestHandler
from a2a.server.routes import (
    add_a2a_routes_to_fastapi,
    create_agent_card_routes,
    create_jsonrpc_routes,
    create_rest_routes,
)
from a2a.server.tasks import InMemoryTaskStore, TaskUpdater
from a2a.types import (
    AgentCapabilities,
    AgentCard,
    AgentInterface,
    AgentProvider,
    AgentSkill,
    Part,
    Task,
    TaskState,
    TaskStatus,
)
from fastapi import FastAPI
from google.protobuf.json_format import MessageToDict


class ClaudeAtlasA2AExecutor(AgentExecutor):
    """
    Official A2A AgentExecutor bridging external A2A tasks to the
    independent Claude Atlas GenAI knowledge service over HTTP.
    """

    def __init__(
        self,
        genai_url: str | None = None,
        query_fn: Callable[[str], Awaitable[str]] | None = None,
    ) -> None:
        self.genai_url = (genai_url or os.getenv("GENAI_SERVICE_URL", "http://localhost:8000")).rstrip("/")
        self.query_fn = query_fn

    async def execute(self, context: RequestContext, event_queue: EventQueue) -> None:
        user_text = context.get_user_input() or "Explain Claude Atlas capabilities."
        task_id = context.task_id or "task-default"
        context_id = context.context_id or "ctx-default"
        if not context.current_task:
            await event_queue.enqueue_event(
                Task(
                    id=task_id,
                    context_id=context_id,
                    status=TaskStatus(state=TaskState.TASK_STATE_SUBMITTED),
                    history=[context.message] if context.message else [],
                )
            )
        updater = TaskUpdater(
            event_queue=event_queue,
            task_id=task_id,
            context_id=context_id,
        )
        await updater.start_work()

        try:
            if self.query_fn is not None:
                reply_text = await self.query_fn(user_text)
            else:
                async with httpx.AsyncClient(timeout=20.0) as client:
                    resp = await client.post(
                        f"{self.genai_url}/v1/assistant/query",
                        json={"query": user_text, "rate_limit_key": "a2a-peer"},
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        citations = ", ".join(
                            c.get("source_url", "") for c in data.get("citations", []) if c.get("source_url")
                        )
                        reply_text = data.get("answer", "")
                        if citations:
                            reply_text += f"\n\nSources: {citations}"
                    else:
                        reply_text = (
                            f"Claude Atlas GenAI backend returned status {resp.status_code}: "
                            f"{resp.text[:300]}"
                        )
            await updater.complete(message=updater.new_agent_message([Part(text=reply_text)]))
        except Exception as exc:
            await updater.failed(
                message=updater.new_agent_message([Part(text=f"A2A execution error: {exc}")])
            )

    async def cancel(self, context: RequestContext, event_queue: EventQueue) -> None:
        updater = TaskUpdater(
            event_queue=event_queue,
            task_id=context.task_id or "task-default",
            context_id=context.context_id or "ctx-default",
        )
        await updater.cancel()


def build_agent_card(base_url: str | None = None) -> AgentCard:
    url = (base_url or os.getenv("A2A_AGENT_URL", "http://localhost:8002")).rstrip("/")
    return AgentCard(
        name="Claude Atlas Discovery & Knowledge Agent",
        description=(
            "Independent educational ecosystem agent providing grounded Claude ecosystem "
            "tool discovery, MCP guidance, and learning recommendations via A2A."
        ),
        version="1.0.0",
        documentation_url=f"{url}/docs",
        provider=AgentProvider(
            organization="Claude Atlas (Independent Educational Platform)",
            url=url,
        ),
        supported_interfaces=[
            AgentInterface(
                url=url,
                protocol_binding="JSONRPC",
                protocol_version="1.0",
            )
        ],
        capabilities=AgentCapabilities(streaming=False, push_notifications=False),
        default_input_modes=["text/plain"],
        default_output_modes=["text/plain"],
        skills=[
            AgentSkill(
                id="discover_claude_tools",
                name="Discover Claude Ecosystem Tools",
                description="Find verified skills, plugins, MCP servers, connectors, agents, and n8n workflows.",
                tags=["mcp", "claude", "discovery", "workflows"],
                examples=["Find a read-only PostgreSQL MCP server for Claude Code."],
            ),
            AgentSkill(
                id="explain_claude_mastery",
                name="Explain Claude Engineering & Mastery",
                description="Provide grounded, citation-backed explanations of prompt caching, RAG, and agent design.",
                tags=["education", "rag", "prompt-caching"],
                examples=["How does Anthropic ephemeral prompt caching cut token costs?"],
            ),
        ],
    )


def create_a2a_app(query_fn: Callable[[str], Awaitable[str]] | None = None) -> FastAPI:
    app = FastAPI(title="Claude Atlas A2A Agent", version="1.0.0")
    card = build_agent_card()
    executor = ClaudeAtlasA2AExecutor(query_fn=query_fn)
    handler = DefaultRequestHandler(
        agent_executor=executor,
        task_store=InMemoryTaskStore(),
        agent_card=card,
    )

    # Alias /.well-known/agent.json and /health before A2A catch-all REST routes
    @app.get("/.well-known/agent.json")
    def agent_json_alias():
        return MessageToDict(card, preserving_proto_field_name=False)

    @app.get("/health")
    def health():
        return {"status": "ok", "service": "claude-atlas-a2a", "protocol": "A2A-1.0"}

    add_a2a_routes_to_fastapi(
        app,
        agent_card_routes=create_agent_card_routes(card, card_url="/.well-known/agent-card.json"),
        jsonrpc_routes=create_jsonrpc_routes(handler, rpc_url="/", enable_v0_3_compat=True),
        rest_routes=create_rest_routes(handler),
    )

    return app


app = create_a2a_app()
