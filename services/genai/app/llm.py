"""
Chat-model access for the GenAI service: OpenRouter via its OpenAI-compatible API.

Every chat workflow obtains its model from `get_chat_model()`, so the provider,
credentials, timeouts and retry policy are configured in exactly one place.
"""

from __future__ import annotations

import logging
from typing import Any

from langchain_openai import ChatOpenAI

from app.config import get_settings

logger = logging.getLogger("claude_atlas.genai.llm")


class MissingLLMConfigError(RuntimeError):
    """Raised when live generation is requested without OPENROUTER_API_KEY."""


class LLMProviderError(RuntimeError):
    """Raised when the chat provider fails after retries. Never carries credentials."""


def get_chat_model(model: str, *, temperature: float = 0.2, max_tokens: int | None = None) -> ChatOpenAI:
    settings = get_settings()
    if not settings.has_openrouter:
        raise MissingLLMConfigError(
            "OPENROUTER_API_KEY is not configured. Live generation requires OPENROUTER_API_KEY."
        )
    return ChatOpenAI(
        model=model,
        api_key=settings.openrouter_api_key,
        base_url=settings.openrouter_base_url,
        temperature=temperature,
        max_tokens=max_tokens or settings.max_output_tokens,
        timeout=settings.llm_timeout_seconds,
        # The OpenAI SDK retries connection errors, 408, 409, 429 and 5xx with backoff.
        max_retries=settings.llm_max_retries,
        default_headers={"X-Title": "Claude Atlas"},
        # GPT-OSS models reason before answering. Low effort keeps reasoning tokens from
        # consuming the output budget; `exclude` keeps reasoning text out of the answer.
        extra_body={"reasoning": {"effort": "low", "exclude": True}},
    )


def invoke_chat(model: str, messages: list[dict[str, str]], **kwargs: Any) -> Any:
    """Invoke the chat model, normalising provider failures into LLMProviderError."""
    llm = get_chat_model(model, **kwargs)
    try:
        msg = llm.invoke(messages)
    except MissingLLMConfigError:
        raise
    except Exception as exc:  # openai/httpx raise many types; never echo their details
        status = getattr(exc, "status_code", None)
        logger.warning("Chat provider request failed (model=%s, status=%s, type=%s)", model, status, type(exc).__name__)
        raise LLMProviderError(f"Chat provider request failed (status={status or 'unknown'}).") from None
    content = msg.content if isinstance(msg.content, str) else str(msg.content or "")
    if not content.strip():
        # Reasoning models can spend the whole token budget on reasoning; surface it
        # instead of returning an empty, citation-less answer.
        raise LLMProviderError("Chat provider returned an empty answer.")
    return msg
