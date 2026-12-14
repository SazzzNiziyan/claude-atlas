from __future__ import annotations

import re
from collections.abc import Callable
from typing import Any, TypedDict

from langgraph.graph import END, START, StateGraph
from langsmith import traceable

from app.rag.pipeline import RagAnswerResponse, answer_with_rag
from app.rag.retriever import RetrievedChunk


class AssistantState(TypedDict, total=False):
    query: str
    user_id: str | None
    rate_limit_key: str
    intent: str
    source_type_filter: str | None
    rag_response: dict[str, Any]
    error: str | None


def classify_assistant_intent(query: str) -> tuple[str, str | None]:
    q = query.lower().strip()
    if q in {"hi", "hello", "hey", "hiya", "good morning", "good afternoon", "good evening", "howdy"}:
        return "greeting", None
    if any(w in q for w in ("error", "fail", "debug", "broken", "troubleshoot", "fix")):
        return "troubleshooting", None
    if any(w in q for w in ("video", "youtube", "watch", "playlist")):
        return "video_learning", None

    has_tool_terms = any(w in q for w in ("mcp", "plugin", "skill", "connector", "agent", "tool", "discover", "server"))
    has_broad_learning = any(w in q for w in ("learn", "path", "beginner", "advanced", "start", "roadmap", "from zero"))
    has_tutorial_only = any(w in q for w in ("tutorial", "course"))

    if has_broad_learning:
        return "learning_recommendation", None
    if has_tutorial_only and not has_tool_terms:
        return "learning_recommendation", "sanity_tutorial"
    if has_tool_terms:
        if re.search(r"\b(explain|how|what is|architecture|understand)\b", q):
            return "tool_discovery", None
        return "tool_discovery", "tool_entry"
    return "tutorial_explanation", None


def build_user_assistant_graph(
    retriever_fn: Callable[[str], list[RetrievedChunk]] | None = None,
    llm_fn: Callable[[str, str, str], tuple[str, int, int, int]] | None = None,
    video_recommender_fn: Callable[[str], list[dict[str, Any]]] | None = None,
    redis_client: Any = None,
):
    """Stateful UserAssistant LangGraph orchestrating intent routing + RAG synthesis."""

    @traceable(name="UserAssistant.route_intent", run_type="chain")
    def route_intent(state: AssistantState) -> AssistantState:
        intent, source_filter = classify_assistant_intent(state["query"])
        return {
            "intent": intent,
            "source_type_filter": state.get("source_type_filter") or source_filter,
        }

    @traceable(name="UserAssistant.grounded_rag", run_type="chain")
    def grounded_rag(state: AssistantState) -> AssistantState:
        if state.get("intent") == "greeting":
            return {
                "rag_response": {
                    "intent": "greeting",
                    "answer": "Hello! I’m Claude Atlas AI Assistant. I can help you understand Claude, MCP servers, AI agents, APIs, RAG, and developer workflows. What would you like to explore?",
                    "citations": [],
                    "model": "local-greeting",
                    "cache_hit": False,
                    "input_tokens": 0,
                    "output_tokens": 0,
                    "cached_input_tokens": 0,
                    "estimated_cost_usd": 0.0,
                    "latency_ms": 0,
                    "citations_valid": False,
                    "guardrail_flags": ["greeting_fast_path"],
                    "video_recommendations": [],
                }
            }
        resp: RagAnswerResponse = answer_with_rag(
            state["query"],
            user_id=state.get("user_id"),
            rate_limit_key=state.get("rate_limit_key", "anonymous"),
            source_type_filter=state.get("source_type_filter"),
            retriever_fn=retriever_fn,
            llm_fn=llm_fn,
            video_recommender_fn=video_recommender_fn,
            redis_client=redis_client,
        )
        return {
            "rag_response": {
                "intent": state.get("intent", "tutorial_explanation"),
                "answer": resp.answer,
                "citations": [c.__dict__ for c in resp.citations],
                "model": resp.model,
                "cache_hit": resp.cache_hit,
                "input_tokens": resp.input_tokens,
                "output_tokens": resp.output_tokens,
                "cached_input_tokens": resp.cached_input_tokens,
                "estimated_cost_usd": resp.estimated_cost_usd,
                "latency_ms": resp.latency_ms,
                "citations_valid": resp.citations_valid,
                "guardrail_flags": resp.guardrail_flags,
                "video_recommendations": resp.video_recommendations,
            }
        }

    builder = StateGraph(AssistantState)
    builder.add_node("route_intent", route_intent)
    builder.add_node("grounded_rag", grounded_rag)
    builder.add_edge(START, "route_intent")
    builder.add_edge("route_intent", "grounded_rag")
    builder.add_edge("grounded_rag", END)
    return builder.compile()
