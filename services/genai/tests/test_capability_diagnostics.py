from __future__ import annotations

import json
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from langchain_core.messages import AIMessage

from app.config import get_settings
from app.llm import LLMProviderError, StructuredOutputError
from app.main import app


@pytest.fixture(autouse=True)
def _env_setup(monkeypatch):
    monkeypatch.setenv("INTERNAL_SERVICE_TOKEN", "test-internal-service-token-123456")
    monkeypatch.setenv("LLM_PROVIDER", "openrouter")
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-or-secret-do-not-leak-123456")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def test_capabilities_requires_internal_auth_and_defaults_to_no_checks():
    client = TestClient(app)

    unauth = client.post("/v1/diagnostics/capabilities", json={"structured_output": True})
    assert unauth.status_code == 401

    default_resp = client.post(
        "/v1/diagnostics/capabilities",
        headers={"Authorization": "Bearer test-internal-service-token-123456"},
        json={},
    )
    assert default_resp.status_code == 200
    body = default_resp.json()
    assert body["checks"] == {}
    assert "sk-or-secret" not in json.dumps(body)
    assert "test-internal-service-token" not in json.dumps(body)


def test_capabilities_structured_output_pass_and_fail_cases():
    client = TestClient(app)
    headers = {"Authorization": "Bearer test-internal-service-token-123456"}

    # PASS
    parsed_mock = MagicMock()
    parsed_mock.model_dump.return_value = {"name": "Claude Atlas Probe", "category": "mcp", "score": 95}
    with patch("app.diagnostics.invoke_structured_with_meta", return_value=(parsed_mock, 1)):
        res = client.post(
            "/v1/diagnostics/capabilities",
            headers=headers,
            json={"structured_output": True},
        )
    assert res.status_code == 200
    so = res.json()["checks"]["structured_output"]
    assert so["status"] == "PASS"
    assert so["validated"] is True
    assert so["attempts"] == 1
    assert so["parsed"]["score"] == 95

    # PASS after 1 retry (attempts == 2)
    with patch("app.diagnostics.invoke_structured_with_meta", return_value=(parsed_mock, 2)):
        res_retry = client.post(
            "/v1/diagnostics/capabilities",
            headers=headers,
            json={"structured_output": True},
        )
    so_retry = res_retry.json()["checks"]["structured_output"]
    assert so_retry["status"] == "PASS"
    assert so_retry["attempts"] == 2

    # FAIL: malformed structured output
    with patch(
        "app.diagnostics.invoke_structured_with_meta",
        side_effect=StructuredOutputError("bad json", attempts=2, last_error="Expecting value"),
    ):
        res_bad = client.post(
            "/v1/diagnostics/capabilities",
            headers=headers,
            json={"structured_output": True},
        )
    so_bad = res_bad.json()["checks"]["structured_output"]
    assert so_bad["status"] == "FAIL"
    assert so_bad["error_category"] == "structured_output_invalid"
    assert so_bad["attempts"] == 2

    # FAIL: provider error
    with patch(
        "app.diagnostics.invoke_structured_with_meta",
        side_effect=LLMProviderError("rate limited", category="rate_limited", status_code=429, provider="openrouter"),
    ):
        res_err = client.post(
            "/v1/diagnostics/capabilities",
            headers=headers,
            json={"structured_output": True},
        )
    so_err = res_err.json()["checks"]["structured_output"]
    assert so_err["status"] == "FAIL"
    assert so_err["error_category"] == "rate_limited"


def test_capabilities_tool_calling_pass_and_fail_cases():
    client = TestClient(app)
    headers = {"Authorization": "Bearer test-internal-service-token-123456"}

    # PASS
    fake_bound = MagicMock()
    fake_bound.invoke.return_value = AIMessage(
        content="",
        tool_calls=[{"id": "tc1", "name": "lookup_test_item", "args": {"item_id": "atlas-probe-1"}}],
    )
    fake_llm = MagicMock()
    fake_llm.bind_tools.return_value = fake_bound
    with patch("app.diagnostics.get_chat_model", return_value=fake_llm):
        res = client.post(
            "/v1/diagnostics/capabilities",
            headers=headers,
            json={"tool_calling": True},
        )
    tc = res.json()["checks"]["tool_calling"]
    assert tc["status"] == "PASS"
    assert tc["tool_name"] == "lookup_test_item"
    assert tc["tool_result"] == "item:atlas-probe-1:ok"

    # FAIL: invalid tool arguments
    fake_bound.invoke.return_value = AIMessage(
        content="",
        tool_calls=[{"id": "tc2", "name": "lookup_test_item", "args": {"item_id": ""}}],
    )
    with patch("app.diagnostics.get_chat_model", return_value=fake_llm):
        res_inv = client.post(
            "/v1/diagnostics/capabilities",
            headers=headers,
            json={"tool_calling": True},
        )
    assert res_inv.json()["checks"]["tool_calling"]["status"] == "FAIL"
    assert res_inv.json()["checks"]["tool_calling"]["error_category"] == "invalid_tool_arguments"

    # FAIL: no tool call returned
    fake_bound.invoke.return_value = AIMessage(content="I cannot call tools.")
    with patch("app.diagnostics.get_chat_model", return_value=fake_llm):
        res_none = client.post(
            "/v1/diagnostics/capabilities",
            headers=headers,
            json={"tool_calling": True},
        )
    assert res_none.json()["checks"]["tool_calling"]["status"] == "FAIL"
    assert res_none.json()["checks"]["tool_calling"]["error_category"] == "no_tool_call_returned"


def test_capabilities_streaming_pass_and_fail_cases():
    client = TestClient(app)
    headers = {"Authorization": "Bearer test-internal-service-token-123456"}

    # PASS
    with patch("app.diagnostics.stream_chat", return_value=iter(["1 ", "2 ", "3"])):
        res = client.post(
            "/v1/diagnostics/capabilities",
            headers=headers,
            json={"streaming": True},
        )
    st = res.json()["checks"]["streaming"]
    assert st["status"] == "PASS"
    assert st["chunk_count"] == 3
    assert st["total_chars"] == 5

    # FAIL: empty stream
    with patch("app.diagnostics.stream_chat", return_value=iter([])):
        res_empty = client.post(
            "/v1/diagnostics/capabilities",
            headers=headers,
            json={"streaming": True},
        )
    assert res_empty.json()["checks"]["streaming"]["status"] == "FAIL"
    assert res_empty.json()["checks"]["streaming"]["error_category"] == "empty_stream"

    # FAIL: provider error
    with patch(
        "app.diagnostics.stream_chat",
        side_effect=LLMProviderError("server error", category="server_error", status_code=503, provider="openrouter"),
    ):
        res_err = client.post(
            "/v1/diagnostics/capabilities",
            headers=headers,
            json={"streaming": True},
        )
    assert res_err.json()["checks"]["streaming"]["status"] == "FAIL"
    assert res_err.json()["checks"]["streaming"]["error_category"] == "server_error"
