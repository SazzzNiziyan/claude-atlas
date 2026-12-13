from __future__ import annotations

from fastapi.testclient import TestClient

from src.server import create_a2a_app

TEST_KEY = "test-a2a-key-0123456789abcdef"
AUTH = {"Authorization": f"Bearer {TEST_KEY}", "A2A-Version": "1.0"}


def test_a2a_agent_card_and_jsonrpc_task_execution():
    async def fake_query(text: str) -> str:
        return f"Grounded A2A answer for: {text}"

    app = create_a2a_app(query_fn=fake_query, api_key=TEST_KEY)
    client = TestClient(app)

    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["protocol"] == "A2A-1.0"

    card_resp = client.get("/.well-known/agent-card.json")
    assert card_resp.status_code == 200
    card_data = card_resp.json()
    assert card_data["name"] == "Claude Atlas Discovery & Knowledge Agent"
    assert len(card_data["skills"]) == 2

    alias_resp = client.get("/.well-known/agent.json")
    assert alias_resp.status_code == 200

    # Official A2A JSON-RPC SendMessage request
    rpc_payload = {
        "jsonrpc": "2.0",
        "id": "req-1",
        "method": "SendMessage",
        "params": {
            "message": {
                "messageId": "msg-1",
                "role": "ROLE_USER",
                "parts": [{"text": "Recommend a PostgreSQL MCP server"}],
            }
        },
    }
    rpc_resp = client.post("/", json=rpc_payload, headers=AUTH)
    assert rpc_resp.status_code == 200
    body = rpc_resp.json()
    assert "result" in body
    assert "Grounded A2A answer" in str(body["result"])


RPC = {
    "jsonrpc": "2.0",
    "id": "req-2",
    "method": "SendMessage",
    "params": {"message": {"messageId": "m2", "role": "ROLE_USER", "parts": [{"text": "hi there"}]}},
}


async def _never(text: str) -> str:  # pragma: no cover - must not be reached
    raise AssertionError("query_fn must not run for unauthenticated requests")


def test_task_endpoints_require_bearer_token():
    client = TestClient(create_a2a_app(query_fn=_never, api_key=TEST_KEY))
    assert client.post("/", json=RPC, headers={"A2A-Version": "1.0"}).status_code == 401
    bad = {"Authorization": "Bearer wrong-key-0123456789", "A2A-Version": "1.0"}
    assert client.post("/", json=RPC, headers=bad).status_code == 401
    # Discovery stays public.
    assert client.get("/.well-known/agent-card.json").status_code == 200


def test_fails_closed_without_configured_key():
    for key in ("", "short", "replace_with_a2a_api_key"):
        client = TestClient(create_a2a_app(query_fn=_never, api_key=key))
        assert client.post("/", json=RPC, headers=AUTH).status_code == 503
        assert client.get("/health").status_code == 200


def test_upstream_errors_are_not_leaked_to_peers():
    async def boom(text: str) -> str:
        raise RuntimeError("postgres password=hunter2 at 10.0.0.5")

    client = TestClient(create_a2a_app(query_fn=boom, api_key=TEST_KEY))
    body = client.post("/", json=RPC, headers=AUTH).json()
    assert "hunter2" not in str(body)
    assert "10.0.0.5" not in str(body)
