from __future__ import annotations

import hashlib
import json
import time
from dataclasses import dataclass
from typing import Any

import tiktoken

from app.config import get_settings

# USD per 1M tokens (documented reference rates for budget estimation).
# OpenRouter ":free" model variants cost nothing (see _rates_for). Unknown models fall
# back to a deliberately high rate so the daily budget cap stays protective if a paid
# model is configured without a pricing entry.
MODEL_PRICING_PER_1M: dict[str, dict[str, float]] = {
    "nvidia/nemotron-3-ultra-550b-a55b": {"input": 0.0, "cached_input": 0.0, "output": 0.0},
    "openai/gpt-oss-120b": {"input": 0.10, "cached_input": 0.10, "output": 0.50},
    "openai/gpt-oss-20b": {"input": 0.05, "cached_input": 0.05, "output": 0.20},
    "gpt-4o-mini": {"input": 0.15, "cached_input": 0.075, "output": 0.60},
    "gpt-4o": {"input": 2.50, "cached_input": 1.25, "output": 10.00},
    "gemini-embedding-001": {"input": 0.15, "cached_input": 0.15, "output": 0.0},
}
UNKNOWN_MODEL_RATES = {"input": 3.00, "cached_input": 0.30, "output": 15.00}
FREE_RATES = {"input": 0.0, "cached_input": 0.0, "output": 0.0}


def _rates_for(model: str) -> dict[str, float]:
    if model.endswith(":free"):
        return FREE_RATES
    return MODEL_PRICING_PER_1M.get(model, UNKNOWN_MODEL_RATES)


_ENCODER = tiktoken.get_encoding("cl100k_base")


def count_tokens(text: str) -> int:
    if not text:
        return 0
    return len(_ENCODER.encode(text))


def estimate_cost_usd(
    model: str,
    input_tokens: int = 0,
    output_tokens: int = 0,
    cached_input_tokens: int = 0,
    embedding_tokens: int = 0,
) -> float:
    rates = _rates_for(model)
    embedding_rate = _rates_for(get_settings().embedding_model)["input"]
    uncached_input = max(0, input_tokens - cached_input_tokens)
    cost = (
        (uncached_input / 1_000_000) * rates["input"]
        + (cached_input_tokens / 1_000_000) * rates["cached_input"]
        + (output_tokens / 1_000_000) * rates["output"]
        + (embedding_tokens / 1_000_000) * embedding_rate
    )
    return round(cost, 6)


def select_model(task_complexity: str, remaining_budget_usd: float | None = None) -> str:
    """
    Cost-aware model routing:
    - When LLM_PROVIDER=openai -> OPENAI_MODEL
    - Simple classification/verification/reranking -> FAST_CHAT_MODEL
    - Low remaining budget (< $1.00) -> FAST_CHAT_MODEL
    - Complex synthesis / architecture / troubleshooting -> effective OpenRouter model
    """
    settings = get_settings()
    if settings.llm_provider == "openai":
        return settings.openai_model
    if remaining_budget_usd is not None and remaining_budget_usd < 1.0:
        return settings.fast_chat_model
    if task_complexity in {"simple", "classification", "extraction", "fast"}:
        return settings.fast_chat_model
    return settings.effective_openrouter_model


@dataclass
class ContextReductionResult:
    kept_chunks: list[dict[str, Any]]
    total_tokens: int
    dropped_count: int


def reduce_context_chunks(
    chunks: list[dict[str, Any]],
    max_tokens: int | None = None,
) -> ContextReductionResult:
    """
    Deduplicate identical/overlapping snippets and enforce hard context token limit.
    """
    budget = max_tokens or get_settings().max_context_tokens
    seen_hashes: set[str] = set()
    kept: list[dict[str, Any]] = []
    running_tokens = 0
    dropped = 0

    for chunk in chunks:
        text = (chunk.get("content") or "").strip()
        if not text:
            dropped += 1
            continue
        fingerprint = hashlib.sha256(text.lower().encode("utf-8")).hexdigest()[:16]
        if fingerprint in seen_hashes:
            dropped += 1
            continue
        tokens = count_tokens(text)
        if running_tokens + tokens > budget:
            dropped += 1
            continue
        seen_hashes.add(fingerprint)
        kept.append({**chunk, "token_count": tokens})
        running_tokens += tokens

    return ContextReductionResult(
        kept_chunks=kept,
        total_tokens=running_tokens,
        dropped_count=dropped,
    )


def build_chat_messages(
    system_prompt: str,
    static_context: str,
    user_query: str,
) -> list[dict[str, str]]:
    """
    OpenAI-format chat messages for the OpenRouter chat model. The static system
    instruction and retrieved reference block form one stable leading system message,
    so providers with automatic prefix caching can reuse it across similar queries.
    """
    system = system_prompt if not static_context else f"{system_prompt}\n\n{static_context}"
    return [
        {"role": "system", "content": system},
        {"role": "user", "content": user_query},
    ]


class SemanticCache:
    """Redis-backed response cache with in-memory LRU fallback."""

    def __init__(self, redis_client: Any = None, ttl_seconds: int = 3600) -> None:
        self.redis = redis_client
        self.ttl = ttl_seconds
        self._local: dict[str, tuple[float, dict[str, Any]]] = {}

    @staticmethod
    def _make_key(query: str, module_filter: str = "") -> str:
        normalized = " ".join(query.lower().split()) + f"|{module_filter.lower()}"
        digest = hashlib.sha256(normalized.encode("utf-8")).hexdigest()
        return f"atlas:rag_cache:{digest}"

    def get(self, query: str, module_filter: str = "") -> dict[str, Any] | None:
        key = self._make_key(query, module_filter)
        if self.redis is not None:
            try:
                raw = self.redis.get(key)
                if raw:
                    return json.loads(raw)
            except Exception:
                pass
        entry = self._local.get(key)
        if entry:
            expires_at, value = entry
            if expires_at > time.time():
                return value
            self._local.pop(key, None)
        return None

    def set(self, query: str, payload: dict[str, Any], module_filter: str = "") -> None:
        key = self._make_key(query, module_filter)
        if self.redis is not None:
            try:
                self.redis.setex(key, self.ttl, json.dumps(payload))
                return
            except Exception:
                pass
        self._local[key] = (time.time() + self.ttl, payload)
