"""Polite, resilient HTTP access for catalogue connectors.

* Per-host minimum interval (rate limiting on our side).
* Retries with exponential backoff + jitter on network errors, 429 and 5xx;
  honours Retry-After and GitHub's X-RateLimit-* headers.
* robots.txt gate for HTML/sitemap sources.
* The GitHub token is only ever sent as an Authorization header to GitHub
  hosts. It is never logged, returned or included in errors.
"""
from __future__ import annotations

import logging
import os
import random
import re
import threading
import time
from dataclasses import dataclass, field
from typing import Any
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser

import httpx

logger = logging.getLogger("claude_atlas.catalog_sync.http")

USER_AGENT = "ClaudeAtlas-CatalogSync/1.0 (+https://github.com/SazzzNiziyan/claude-atlas)"
GITHUB_API_HOSTS = {"api.github.com"}
RETRYABLE_STATUS = {429, 500, 502, 503, 504}


class FetchError(Exception):
    """A request failed after retries (message never contains credentials)."""

    def __init__(self, url: str, reason: str, status: int | None = None) -> None:
        super().__init__(f"{redact(url)}: {reason}")
        self.status = status


def redact(text: str) -> str:
    token = os.environ.get("GITHUB_TOKEN", "")
    out = text.replace(token, "[REDACTED]") if token else text
    return re.sub(r"(gh[pousr]_|github_pat_)[A-Za-z0-9_]{10,}", "[REDACTED]", out)


@dataclass
class PoliteClient:
    min_interval: dict[str, float] = field(default_factory=dict)
    default_interval: float = 0.5
    max_retries: int = 5
    timeout: float = 30.0
    _last: dict[str, float] = field(default_factory=dict)
    _robots: dict[str, RobotFileParser | None] = field(default_factory=dict)

    def __post_init__(self) -> None:
        self._lock = threading.Lock()
        self._client = httpx.Client(
            timeout=self.timeout,
            headers={"User-Agent": USER_AGENT},
            follow_redirects=True,
        )

    def close(self) -> None:
        self._client.close()

    # -- pacing -----------------------------------------------------------
    def _pace(self, host: str) -> None:
        """Reserve the next request slot for `host` (thread-safe), then wait for it."""
        interval = self.min_interval.get(host, self.default_interval)
        with self._lock:
            slot = max(time.monotonic(), self._last.get(host, 0.0) + interval)
            self._last[host] = slot
        wait = slot - time.monotonic()
        if wait > 0:
            time.sleep(wait)

    # -- robots -------------------------------------------------------------
    def allowed_by_robots(self, url: str) -> bool:
        parsed = urlparse(url)
        base = f"{parsed.scheme}://{parsed.netloc}"
        if base not in self._robots:
            rp: RobotFileParser | None = RobotFileParser()
            try:
                resp = self._client.get(f"{base}/robots.txt")
                if resp.status_code == 200:
                    rp.parse(resp.text.splitlines())  # type: ignore[union-attr]
                else:
                    rp = None  # no robots.txt: everything allowed
            except httpx.HTTPError:
                rp = None
            self._robots[base] = rp
        rp = self._robots[base]
        return True if rp is None else rp.can_fetch(USER_AGENT, url)

    # -- requests -----------------------------------------------------------
    def request(
        self,
        method: str,
        url: str,
        *,
        github_auth: bool = False,
        respect_robots: bool = False,
        **kwargs: Any,
    ) -> httpx.Response:
        if respect_robots and not self.allowed_by_robots(url):
            raise FetchError(url, "disallowed by robots.txt")
        host = urlparse(url).netloc
        headers = dict(kwargs.pop("headers", None) or {})
        if github_auth:
            token = os.environ.get("GITHUB_TOKEN", "").strip().strip('"')
            if host in GITHUB_API_HOSTS and token:
                headers["Authorization"] = f"Bearer {token}"
            headers.setdefault("Accept", "application/vnd.github+json")
            headers.setdefault("X-GitHub-Api-Version", "2022-11-28")

        last_reason = "unknown"
        for attempt in range(self.max_retries + 1):
            self._pace(host)
            try:
                resp = self._client.request(method, url, headers=headers, **kwargs)
            except httpx.HTTPError as exc:
                last_reason = type(exc).__name__
                self._backoff(attempt, None)
                continue

            if github_auth and resp.status_code in (403, 429):
                remaining = resp.headers.get("x-ratelimit-remaining")
                reset = resp.headers.get("x-ratelimit-reset")
                if remaining == "0" and reset:
                    sleep_for = max(1.0, float(reset) - time.time() + 2)
                    logger.warning("GitHub rate limit reached; sleeping %.0fs", sleep_for)
                    time.sleep(min(sleep_for, 3700))
                    continue
                if "retry-after" in resp.headers or "secondary rate limit" in resp.text.lower():
                    self._backoff(attempt, resp.headers.get("retry-after"), floor=60)
                    continue

            if resp.status_code in RETRYABLE_STATUS:
                last_reason = f"HTTP {resp.status_code}"
                self._backoff(attempt, resp.headers.get("retry-after"))
                continue
            return resp
        raise FetchError(url, f"gave up after {self.max_retries} retries ({last_reason})")

    def get(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("GET", url, **kwargs)

    def post(self, url: str, **kwargs: Any) -> httpx.Response:
        return self.request("POST", url, **kwargs)

    @staticmethod
    def _backoff(attempt: int, retry_after: str | None, floor: float = 0.0) -> None:
        if retry_after:
            try:
                time.sleep(max(floor, min(float(retry_after), 600)))
                return
            except ValueError:
                pass
        delay = max(floor, min(120.0, (2**attempt) + random.uniform(0, 1)))
        time.sleep(delay)
