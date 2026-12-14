"""Bearer-token protection for the MCP streamable-HTTP transport.

Pure ASGI middleware (not BaseHTTPMiddleware) so streamed MCP responses are not
buffered. The server refuses to listen on a non-loopback interface without a
token, so a container can never expose the catalogue tools unauthenticated.
"""
from __future__ import annotations

import hmac
from collections.abc import Awaitable, Callable, MutableMapping
from typing import Any

Scope = MutableMapping[str, Any]
Message = MutableMapping[str, Any]
Receive = Callable[[], Awaitable[Message]]
Send = Callable[[Message], Awaitable[None]]
ASGIApp = Callable[[Scope, Receive, Send], Awaitable[None]]

LOOPBACK_HOSTS = {"127.0.0.1", "localhost", "::1"}
_PLACEHOLDERS = {"", "changeme", "change_me", "replace_with_mcp_auth_token"}


def usable_token(value: str | None) -> str | None:
    if not value or len(value) < 16 or value.strip().lower() in _PLACEHOLDERS:
        return None
    return value


class BearerTokenASGI:
    def __init__(self, app: ASGIApp, token: str) -> None:
        self.app = app
        self.token = token.encode()

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        if scope.get("method", "GET") == "GET" and scope.get("path") == "/health":
            await send(
                {
                    "type": "http.response.start",
                    "status": 200,
                    "headers": [(b"content-type", b"application/json")],
                }
            )
            await send(
                {
                    "type": "http.response.body",
                    "body": b'{"status":"ok","service":"claude-atlas-mcp"}',
                }
            )
            return
        auth = b""
        for name, value in scope.get("headers", []):
            if name == b"authorization":
                auth = value
                break
        presented = auth[7:].strip() if auth[:7].lower() == b"bearer " else b""
        if presented and hmac.compare_digest(presented, self.token):
            await self.app(scope, receive, send)
            return
        await send(
            {
                "type": "http.response.start",
                "status": 401,
                "headers": [(b"content-type", b"application/json"), (b"www-authenticate", b"Bearer")],
            }
        )
        await send({"type": "http.response.body", "body": b'{"error":"Invalid or missing bearer token."}'})


def protect(app: ASGIApp, host: str, token: str | None) -> ASGIApp:
    """Wrap `app` with bearer auth; refuse to serve non-loopback hosts without a token."""
    usable = usable_token(token)
    if usable:
        return BearerTokenASGI(app, usable)
    if host not in LOOPBACK_HOSTS:
        raise RuntimeError(
            f"Refusing to serve MCP on {host!r} without MCP_AUTH_TOKEN (>=16 chars). "
            "Set MCP_AUTH_TOKEN or bind to 127.0.0.1."
        )
    return app
