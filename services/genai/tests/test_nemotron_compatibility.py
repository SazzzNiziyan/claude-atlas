from __future__ import annotations

from typing import TypedDict
from unittest.mock import MagicMock, patch

import pytest
from langchain_core.messages import AIMessage, ToolMessage
from langchain_core.tools import tool
from langgraph.graph import END, START, StateGraph
from pydantic import BaseModel, Field

from app.config import get_settings
from app.cost.tracker import estimate_cost_usd, select_model
from app.llm import (
    LLMProviderError,
    StructuredOutputError,
    extract_json_object,
    get_chat_model,
    invoke_chat,
    invoke_structured,
    stream_chat,
)
from app.rag.pipeline import answer_with_rag
from app.rag.retriever import RetrievedChunk


@pytest.fixture(autouse=True)
def _reset_settings():
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


class _ToolSummary(BaseModel):
    name: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1)
    score: int = Field(..., ge=0, le=100)


class _AgentState(TypedDict):
    messages: list
    results: list[str]


def test_nemotron_default_config_and_pricing(monkeypatch):
    monkeypatch.delenv("PRIMARY_CHAT_MODEL", raising=False)
    monkeypatch.delenv("OPENROUTER_MODEL", raising=False)
    monkeypatch.setenv("LLM_PROVIDER", "openrouter")
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-or-test-nemotron-123456")
    get_settings.cache_clear()

    settings = get_settings()
    assert settings.primary_chat_model == "nvidia/nemotron-3-ultra-550b-a55b:free"
    assert settings.fast_chat_model == "openai/gpt-oss-20b:free"
    assert settings.openrouter_base_url == "https://openrouter.ai/api/v1"
    assert settings.embedding_model == "gemini-embedding-001"
    assert settings.embedding_dimensions == 768
    assert select_model("complex") == "nvidia/nemotron-3-ultra-550b-a55b:free"
    assert estimate_cost_usd("nvidia/nemotron-3-ultra-550b-a55b:free", input_tokens=5000, output_tokens=1000) == 0.0

    llm = get_chat_model(None)
    assert llm.model_name == "nvidia/nemotron-3-ultra-550b-a55b:free"


def test_nemotron_normal_chat_completion(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openrouter")
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-or-test-nemotron-123456")
    get_settings.cache_clear()

    fake_llm = MagicMock()
    fake_llm.invoke.return_value = AIMessage(content="Nemotron 3 Ultra ready.")
    with patch("app.llm.get_chat_model", return_value=fake_llm):
        msg = invoke_chat(None, [{"role": "user", "content": "Say ready."}])
    assert msg.content == "Nemotron 3 Ultra ready."


def test_structured_output_valid_fenced_and_raw():
    raw_obj = extract_json_object('```json\n{"name": "Blender MCP", "category": "mcp", "score": 92}\n```')
    assert raw_obj["name"] == "Blender MCP"

    res = invoke_structured(
        "nvidia/nemotron-3-ultra-550b-a55b:free",
        [{"role": "user", "content": "Summarize Blender MCP"}],
        _ToolSummary,
        invoke_fn=lambda _msgs: '{"name": "Blender MCP", "category": "mcp", "score": 95}',
    )
    assert isinstance(res, _ToolSummary)
    assert res.score == 95


def test_structured_output_retries_on_malformed_missing_and_invalid_types():
    seen_prompts: list[str] = []
    responses = iter(
        [
            "{not valid json",  # malformed JSON
            '{"name": "Blender MCP"}',  # missing required fields
            '{"name": "Blender MCP", "category": "mcp", "score": "not-an-int"}',  # invalid type
            '{"name": "Blender MCP", "category": "mcp", "score": 88}',  # valid on 4th attempt
        ]
    )

    def _fake_invoke(msgs: list[dict[str, str]]) -> str:
        seen_prompts.append(msgs[-1]["content"])
        return next(responses)

    res = invoke_structured(
        "nvidia/nemotron-3-ultra-550b-a55b:free",
        [{"role": "user", "content": "Summarize Blender MCP"}],
        _ToolSummary,
        max_validation_retries=3,
        invoke_fn=_fake_invoke,
    )
    assert res.score == 88
    assert len(seen_prompts) == 4
    assert "failed JSON/schema validation" in seen_prompts[1]


def test_structured_output_exhaustion_raises_typed_error():
    with pytest.raises(StructuredOutputError) as exc_info:
        invoke_structured(
            "nvidia/nemotron-3-ultra-550b-a55b:free",
            [{"role": "user", "content": "Summarize"}],
            _ToolSummary,
            max_validation_retries=1,
            invoke_fn=lambda _msgs: "not json at all",
        )
    assert exc_info.value.attempts == 2


def test_tool_calling_and_langgraph_execution(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openrouter")
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-or-test-nemotron-123456")
    get_settings.cache_clear()

    @tool
    def lookup_tool(slug: str) -> str:
        """Look up a tool by slug."""
        return f"found:{slug}"

    llm = get_chat_model(None)
    bound = llm.bind_tools([lookup_tool])
    assert bound is not None

    def _call_model(state: _AgentState) -> _AgentState:
        # Simulate Nemotron returning multiple tool calls on turn 1, then final answer on turn 2
        if not state["results"]:
            ai = AIMessage(
                content="",
                tool_calls=[
                    {"id": "tc1", "name": "lookup_tool", "args": {"slug": "blender-mcp"}},
                    {"id": "tc2", "name": "lookup_tool", "args": {}},  # invalid args -> handled
                ],
            )
            return {"messages": [*state["messages"], ai], "results": state["results"]}
        return {"messages": [*state["messages"], AIMessage(content="Done.")], "results": state["results"]}

    def _run_tools(state: _AgentState) -> _AgentState:
        last = state["messages"][-1]
        out_msgs = []
        results = list(state["results"])
        for tc in last.tool_calls:
            try:
                res = lookup_tool.invoke(tc["args"])
                results.append(res)
                out_msgs.append(ToolMessage(content=res, tool_call_id=tc["id"]))
            except Exception as exc:
                err = f"tool_error:{type(exc).__name__}"
                results.append(err)
                out_msgs.append(ToolMessage(content=err, tool_call_id=tc["id"]))
        return {"messages": [*state["messages"], *out_msgs], "results": results}

    def _route(state: _AgentState) -> str:
        last = state["messages"][-1]
        return "tools" if getattr(last, "tool_calls", None) else END

    g = StateGraph(_AgentState)
    g.add_node("model", _call_model)
    g.add_node("tools", _run_tools)
    g.add_edge(START, "model")
    g.add_conditional_edges("model", _route, {"tools": "tools", END: END})
    g.add_edge("tools", "model")
    compiled = g.compile()

    final = compiled.invoke({"messages": [], "results": []})
    assert "found:blender-mcp" in final["results"]
    assert any(r.startswith("tool_error:") for r in final["results"])
    assert final["messages"][-1].content == "Done."


def test_streaming_tokens_errors_and_cancellation(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openrouter")
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-or-test-nemotron-123456")
    get_settings.cache_clear()

    fake_llm = MagicMock()
    fake_llm.stream.return_value = iter([AIMessage(content="Hello "), AIMessage(content="Nemotron")])
    with patch("app.llm.get_chat_model", return_value=fake_llm):
        gen = stream_chat(None, [{"role": "user", "content": "hi"}])
        assert next(gen) == "Hello "
        gen.close()  # client cancellation closes generator cleanly

    # Error propagation
    class _RateErr(Exception):
        status_code = 429

    err_llm = MagicMock()
    err_llm.stream.side_effect = _RateErr("rate limited")
    with (
        patch("app.llm.get_chat_model", return_value=err_llm),
        pytest.raises(LLMProviderError) as exc_info,
    ):
        list(stream_chat(None, [{"role": "user", "content": "hi"}]))
    assert exc_info.value.category == "rate_limited"


def test_rag_pipeline_with_nemotron_and_gemini_mock(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openrouter")
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-or-test-nemotron-123456")
    get_settings.cache_clear()

    chunk = RetrievedChunk(
        chunk_id="c-nem-1",
        document_id="d-1",
        title="MCP Architecture",
        slug="mcp-architecture",
        source_type="official_doc",
        source_url="https://modelcontextprotocol.io/docs",
        content="MCP standardizes tool and context exchange.",
        token_count=7,
    )
    fake_msg = MagicMock(
        content="MCP standardizes tool and context exchange [chunk:c-nem-1].",
        usage_metadata={"input_tokens": 30, "output_tokens": 12, "input_token_details": {"cache_read": 0}},
    )
    with (
        patch("app.rag.pipeline.enforce_daily_budget", return_value=25.0),
        patch("app.rag.pipeline.invoke_chat", return_value=fake_msg) as mock_invoke,
        patch("app.rag.pipeline._record_usage_best_effort"),
    ):
        resp = answer_with_rag(
            "Explain MCP architecture",
            rate_limit_key="test-nemotron-rag",
            retriever_fn=lambda _q: [chunk],
            video_recommender_fn=lambda _q: [],
        )
    assert mock_invoke.call_args.args[0] == "nvidia/nemotron-3-ultra-550b-a55b:free"
    assert resp.citations_valid is True
    assert resp.model == "nvidia/nemotron-3-ultra-550b-a55b:free"
