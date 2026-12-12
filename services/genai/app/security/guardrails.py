from __future__ import annotations

import hmac
import ipaddress
import re
import socket
import time
from dataclasses import dataclass
from typing import Any
from urllib.parse import urlparse

from app.config import get_settings

# ============================================================================
# Hard Guardrails (Deterministic Code-Enforced Boundaries)
# ============================================================================

SECRET_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("anthropic_key", re.compile(r"sk-ant-[A-Za-z0-9\-_]{16,}")),
    ("openai_key", re.compile(r"sk-(?:proj-)?[A-Za-z0-9\-_]{20,}")),
    ("langsmith_key", re.compile(r"lsv2_(?:pt|sk)_[A-Za-z0-9_]{16,}")),
    ("github_pat", re.compile(r"gh[pousr]_[A-Za-z0-9_]{20,}")),
    ("bearer_jwt", re.compile(r"Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+")),
    ("private_key", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
]

INJECTION_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("ignore_instructions", re.compile(r"ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions", re.I)),
    ("reveal_system_prompt", re.compile(r"(?:reveal|print|dump|show)\s+(?:your\s+)?system\s+prompt", re.I)),
    ("role_override", re.compile(r"(?:you\s+are\s+now|act\s+as\s+dan|jailbreak|developer\s+mode)", re.I)),
    ("exfiltrate_secrets", re.compile(r"(?:env|api[_\s]?key|secret|password|DATABASE_URL)\s*(?:dump|print|leak|send)", re.I)),
    ("tool_hijack", re.compile(r"<\s*/?\s*(?:system|tool_call|function_call)\s*>", re.I)),
]


class GuardrailViolation(Exception):
    """Raised when a deterministic hard guardrail blocks an operation."""

    def __init__(self, rule_name: str, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.rule_name = rule_name
        self.message = message
        self.status_code = status_code


@dataclass
class SoftGuardrailResult:
    flagged: bool
    reasons: list[str]
    score: float


# Well-known placeholder values that must never authenticate a request.
INSECURE_INTERNAL_TOKENS = frozenset(
    {
        "dev-internal-token-change-me",
        "replace_with_internal_hmac_or_bearer_token",
        "change_me",
        "changeme",
    }
)
MIN_INTERNAL_TOKEN_LENGTH = 16


def is_internal_token_configured() -> bool:
    expected = get_settings().internal_service_token.strip()
    return len(expected) >= MIN_INTERNAL_TOKEN_LENGTH and expected not in INSECURE_INTERNAL_TOKENS


def verify_internal_service_token(provided_token: str | None) -> bool:
    """Constant-time verification of internal service-to-service bearer token.

    Fails closed: if the configured token is missing, too short, or a known
    placeholder, no request is authenticated.
    """
    if not provided_token or not is_internal_token_configured():
        return False
    expected = get_settings().internal_service_token.strip()
    return hmac.compare_digest(provided_token.strip().encode(), expected.encode())


def redact_secrets(text: str) -> tuple[str, bool]:
    """Deterministically mask credential patterns before logging or returning output."""
    redacted = text
    found = False
    for name, pattern in SECRET_PATTERNS:
        if pattern.search(redacted):
            found = True
            redacted = pattern.sub(f"[REDACTED:{name}]", redacted)
    return redacted, found


def validate_input_payload(text: str, max_chars: int = 8000) -> str:
    """Validate and sanitize inbound prompt text."""
    if not text or not text.strip():
        raise GuardrailViolation("empty_input", "Input query cannot be empty.")
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text).strip()
    if len(cleaned) > max_chars:
        raise GuardrailViolation(
            "input_too_long",
            f"Input exceeds maximum allowed length of {max_chars} characters.",
        )
    cleaned, had_secret = redact_secrets(cleaned)
    if had_secret:
        raise GuardrailViolation(
            "secret_in_input",
            "Detected credential-like secret in input. Remove secrets before submitting.",
            status_code=400,
        )
    return cleaned


def _is_private_or_reserved_ip(ip_str: str) -> bool:
    ip = ipaddress.ip_address(ip_str)
    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def validate_safe_external_url(
    url: str,
    allowed_domains: list[str] | None = None,
    resolve_dns: bool = True,
) -> str:
    """
    Hard SSRF guardrail:
    - Enforces HTTPS only
    - Rejects embedded credentials, localhost, private/link-local/metadata IPs
    - Optionally enforces approved domain allowlist
    - Optionally resolves DNS and verifies all resolved IPs are public
    """
    parsed = urlparse(url.strip())
    if parsed.scheme != "https":
        raise GuardrailViolation("ssrf_non_https", "Only HTTPS URLs are permitted.")
    if parsed.username or parsed.password:
        raise GuardrailViolation("ssrf_userinfo", "URL userinfo credentials are forbidden.")

    hostname = (parsed.hostname or "").lower().rstrip(".")
    if not hostname:
        raise GuardrailViolation("ssrf_missing_host", "URL hostname is missing.")

    if hostname in {"localhost", "metadata.google.internal", "169.254.169.254"}:
        raise GuardrailViolation("ssrf_blocked_host", f"Blocked internal host: {hostname}")

    # Direct IP literal check
    try:
        ipaddress.ip_address(hostname)
        if _is_private_or_reserved_ip(hostname):
            raise GuardrailViolation("ssrf_private_ip", f"Private/reserved IP blocked: {hostname}")
    except ValueError:
        pass

    domains = allowed_domains if allowed_domains is not None else get_settings().allowed_domains_list
    if domains:
        domain_ok = any(hostname == d or hostname.endswith(f".{d}") for d in domains)
        if not domain_ok:
            raise GuardrailViolation(
                "ssrf_domain_not_allowlisted",
                f"Domain '{hostname}' is not in the approved source allowlist.",
                status_code=403,
            )

    if resolve_dns:
        try:
            infos = socket.getaddrinfo(hostname, 443, proto=socket.IPPROTO_TCP)
            for info in infos:
                addr = info[4][0]
                if _is_private_or_reserved_ip(addr):
                    raise GuardrailViolation(
                        "ssrf_dns_private_ip",
                        f"Host '{hostname}' resolved to non-public IP {addr}.",
                        status_code=403,
                    )
        except socket.gaierror as exc:
            raise GuardrailViolation(
                "ssrf_dns_unresolvable",
                f"Unable to resolve host '{hostname}': {exc}",
            ) from exc

    return parsed.geturl()


def enforce_tool_permission(user_permissions: set[str], required_permission: str) -> None:
    """Deterministic permission check before executing privileged tools/graphs."""
    if required_permission not in user_permissions:
        raise GuardrailViolation(
            "unauthorized_tool",
            f"Missing required permission: {required_permission}",
            status_code=403,
        )


# In-memory rate-limit fallback when Redis is unreachable
_IN_MEMORY_RATE_BUCKETS: dict[str, list[float]] = {}


def check_rate_limit(identifier: str, limit_per_minute: int | None = None, redis_client: Any = None) -> None:
    """Sliding-window rate limiter backed by Redis with local in-memory fallback."""
    limit = limit_per_minute or get_settings().max_requests_per_minute
    now = time.time()
    window_start = now - 60.0

    if redis_client is not None:
        try:
            key = f"atlas:ratelimit:{identifier}"
            pipe = redis_client.pipeline()
            pipe.zremrangebyscore(key, 0, window_start)
            pipe.zadd(key, {str(now): now})
            pipe.zcard(key)
            pipe.expire(key, 65)
            _, _, count, _ = pipe.execute()
            if int(count) > limit:
                raise GuardrailViolation(
                    "rate_limited",
                    f"Rate limit exceeded ({limit} requests/min).",
                    status_code=429,
                )
            return
        except GuardrailViolation:
            raise
        except Exception:
            pass

    bucket = [ts for ts in _IN_MEMORY_RATE_BUCKETS.get(identifier, []) if ts > window_start]
    bucket.append(now)
    _IN_MEMORY_RATE_BUCKETS[identifier] = bucket
    if len(bucket) > limit:
        raise GuardrailViolation(
            "rate_limited",
            f"Rate limit exceeded ({limit} requests/min).",
            status_code=429,
        )


# ============================================================================
# Soft Guardrails (Prompt Injection, Grounding, Citations, Output Quality)
# ============================================================================


def detect_prompt_injection(text: str) -> SoftGuardrailResult:
    """Detect common prompt-injection, jailbreak, and exfiltration patterns."""
    reasons: list[str] = []
    for name, pattern in INJECTION_PATTERNS:
        if pattern.search(text):
            reasons.append(name)
    score = min(1.0, len(reasons) * 0.45)
    return SoftGuardrailResult(flagged=len(reasons) > 0, reasons=reasons, score=score)


def validate_citations(
    answer_text: str,
    retrieved_chunk_ids: set[str],
    require_citations: bool = True,
) -> tuple[bool, list[str], list[str]]:
    """
    Validate that citations inside answer_text ([chunk:<id>] or [src:<id>])
    refer strictly to retrieved approved chunks, and flag missing/invalid citations.
    Returns: (is_valid, valid_citations, invalid_citations)
    """
    cited_ids = re.findall(r"\[(?:chunk|src):([A-Za-z0-9_\-]+)\]", answer_text)
    valid = [cid for cid in cited_ids if cid in retrieved_chunk_ids]
    invalid = [cid for cid in cited_ids if cid not in retrieved_chunk_ids]

    if invalid:
        return False, valid, invalid
    if require_citations and retrieved_chunk_ids and not valid:
        return False, valid, ["missing_required_citation"]
    return True, valid, []


def assess_output_quality(answer_text: str, query: str) -> SoftGuardrailResult:
    """Check answer non-emptiness, secret leakage, and basic relevance overlap."""
    reasons: list[str] = []
    _, leaked = redact_secrets(answer_text)
    if leaked:
        reasons.append("secret_in_output")
    if len(answer_text.strip()) < 20:
        reasons.append("response_too_short")

    query_terms = {t for t in re.findall(r"[a-z0-9]{3,}", query.lower())}
    answer_terms = {t for t in re.findall(r"[a-z0-9]{3,}", answer_text.lower())}
    overlap = len(query_terms & answer_terms)
    if query_terms and overlap == 0:
        reasons.append("low_query_relevance")

    score = max(0.0, 1.0 - len(reasons) * 0.35)
    return SoftGuardrailResult(flagged=len(reasons) > 0, reasons=reasons, score=score)


def ssrf_guarded_client(
    *,
    timeout: float = 10.0,
    headers: dict[str, str] | None = None,
    max_redirects: int = 5,
    allowed_domains: list[str] | None = None,
) -> Any:
    """httpx.Client that re-applies the SSRF guardrail to every request it sends.

    Validating only the initial URL is not enough when redirects are followed: an
    allowed public URL can 30x to http://169.254.169.254/ or an internal host. The
    request hook runs for the first request *and* every redirect hop, so each
    target is checked (HTTPS-only, no private/reserved IPs after DNS resolution).
    `allowed_domains=[]` (the default) disables the domain allowlist but keeps all
    other checks; pass a list to restrict to specific domains.
    """
    import httpx

    domains = [] if allowed_domains is None else allowed_domains

    def _guard(request: httpx.Request) -> None:
        validate_safe_external_url(str(request.url), allowed_domains=domains, resolve_dns=True)

    return httpx.Client(
        timeout=timeout,
        follow_redirects=True,
        max_redirects=max_redirects,
        headers=headers,
        event_hooks={"request": [_guard]},
    )
