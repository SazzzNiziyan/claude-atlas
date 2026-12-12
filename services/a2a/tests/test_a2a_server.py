from __future__ import annotations

from fastapi.testclient import TestClient

from src.server import create_a2a_app


def test_a2a_agent_card_and_jsonrpc_task_execution():
    async def fake_query(text: str) -> str:
        return f"Grounded A2A answer for: {text}"

    app = create_a2a_app(query_fn=fake_query)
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
    rpc_resp = client.post("/", json=rpc_payload, headers={"A2A-Version": "1.0"})
    assert rpc_resp.status_code == 200
    body = rpc_resp.json()
    assert "result" in body
    assert "Grounded A2A answer" in str(body["result"])
