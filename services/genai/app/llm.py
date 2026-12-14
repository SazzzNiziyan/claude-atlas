"""
Chat-model access for the GenAI service supporting OpenRouter and OpenAI independently.

Every chat workflow obtains its model from `get_chat_model()` / `invoke_chat()`, so
provider selection, credentials, timeouts, retries, and error normalization are
configured in one place without silent cross-provider fallback.
"""

from __future__ import annotations

import logging
from typing import Any, Literal

from langchain_openai import ChatOpenAI

from app.config import get_settings

logger = logging.getLogger("claude_atlas.genai.llm")

ProviderName = Literal["openrouter", "openai"]


class MissingLLMConfigError(RuntimeError):
    """Raised when live generation is requested without a usable provider API key."""


class LLMProviderError(RuntimeError):
    """Raised when the chat provider fails after retries. Never carries credentials."""

    def __init__(
        self,
        message: str,
        *,
        category: str = "unknown_error",
        status_code: int | None = None,
        provider: str | None = None,
    ) -> None:
        super().__init__(message)
        self.category = category
        self.status_code = status_code
        self.provider = provider


def resolve_provider(provider: str | None = None) -> ProviderName:
    settings = get_settings()
    selected = (provider or settings.llm_provider or "openrouter").strip().lower()
    if selected not in ("openrouter", "openai"):
        raise MissingLLMConfigError(f"Unsupported LLM_PROVIDER={selected!r}; expected 'openrouter' or 'openai'.")
    return selected  # type: ignore[return-value]


def ensure_llm_configured(provider: ProviderName | None = None) -> ProviderName:
    """Validate that the active LLM provider has its API key configured."""
    settings = get_settings()
    active_provider = resolve_provider(provider)
    if active_provider == "openai":
        if not settings.has_openai:
            raise MissingLLMConfigError(
                "OPENAI_API_KEY is not configured. Live OpenAI generation requires OPENAI_API_KEY."
            )
    elif not settings.has_openrouter:
        raise MissingLLMConfigError(
            "OPENROUTER_API_KEY is not configured. Live OpenRouter generation requires OPENROUTER_API_KEY."
        )
    return active_provider


def _extract_status_code(exc: BaseException) -> int | None:
    """Safely extract an HTTP status code from an exception or its wrapped cause chain."""
    seen: set[int] = set()
    cur: BaseException | None = exc
    while cur is not None and id(cur) not in seen:
        seen.add(id(cur))
        raw = getattr(cur, "status_code", None) or getattr(cur, "code", None)
        if raw is None:
            resp = getattr(cur, "response", None)
            raw = getattr(resp, "status_code", None) if resp is not None else None
        if raw is not None:
            try:
                return int(raw)
            except (TypeError, ValueError):
                pass
        cur = cur.__cause__ or cur.__context__
    return None


def classify_provider_exception(exc: BaseException) -> tuple[str, int | None]:
    """Classify HTTP/SDK exceptions into a sanitized diagnostic error category."""
    preset_category = getattr(exc, "category", None)
    status_int = _extract_status_code(exc)
    if isinstance(preset_category, str) and preset_category and preset_category != "unknown_error":
        return preset_category, status_int

    parts: list[str] = []
    seen: set[int] = set()
    cur: BaseException | None = exc
    while cur is not None and id(cur) not in seen:
        seen.add(id(cur))
        parts.append(str(cur).lower())
        parts.append(type(cur).__name__.lower())
        cur = cur.__cause__ or cur.__context__
    combined = " ".join(parts)

    if status_int in (401, 403) or "api key" in combined or "authentication" in combined or "unauthorized" in combined or "permission" in combined:
        return "invalid_api_key", status_int
    if status_int == 402 or "insufficient_quota" in combined or "quota" in combined or "credit" in combined or "billing" in combined:
        return "insufficient_quota", status_int
    if status_int == 429 or "rate limit" in combined or "rate_limit" in combined or "resource_exhausted" in combined:
        return "rate_limited", status_int
    if status_int == 404 or "model_not_found" in combined or "not found" in combined:
        return "unsupported_model", status_int
    if "timeout" in combined or "timed out" in combined or "connect" in combined or "network" in combined or "dns" in combined:
        return "network_error", status_int
    if status_int is not None and status_int >= 500:
        return "server_error", status_int
    return "unknown_error", status_int


def get_chat_model(
    model: str | None = None,
    *,
    provider: ProviderName | None = None,
    temperature: float = 0.2,
    max_tokens: int | None = None,
) -> ChatOpenAI:
    settings = get_settings()
    active_provider = ensure_llm_configured(provider)

    if active_provider == "openai":
        chosen_model = (model or settings.openai_model).strip()
        return ChatOpenAI(
            model=chosen_model,
            api_key=settings.openai_api_key,
            base_url=settings.openai_base_url,
            temperature=temperature,
            max_tokens=max_tokens or settings.max_output_tokens,
            timeout=settings.llm_timeout_seconds,
            max_retries=settings.llm_max_retries,
        )

    chosen_model = (model or settings.effective_openrouter_model).strip()
    return ChatOpenAI(
        model=chosen_model,
        api_key=settings.openrouter_api_key,
        base_url=settings.openrouter_base_url,
        temperature=temperature,
        max_tokens=max_tokens or settings.max_output_tokens,
        timeout=settings.llm_timeout_seconds,
        max_retries=settings.llm_max_retries,
        default_headers={"X-Title": "Claude Atlas"},
        extra_body={"reasoning": {"effort": "low", "exclude": True}},
    )


def invoke_chat(
    model: str | None,
    messages: list[dict[str, str]],
    *,
    provider: ProviderName | None = None,
    **kwargs: Any,
) -> Any:
    """Invoke the configured chat model without silent cross-provider fallback."""
    active_provider = resolve_provider(provider)
    llm = get_chat_model(model, provider=active_provider, **kwargs)
    try:
        msg = llm.invoke(messages)
    except MissingLLMConfigError:
        raise
    except Exception as exc:
        category, status = classify_provider_exception(exc)
        logger.warning(
            "Chat provider request failed (provider=%s, model=%s, category=%s, status=%s, type=%s)",
            active_provider,
            model,
            category,
            status,
            type(exc).__name__,
        )
        raise LLMProviderError(
            f"Chat provider request failed (provider={active_provider}, category={category}, status={status or 'unknown'}).",
            category=category,
            status_code=status,
            provider=active_provider,
        ) from None
    content = msg.content if isinstance(msg.content, str) else str(msg.content or "")
    if not content.strip():
        raise LLMProviderError(
            "Chat provider returned an empty answer.",
            category="empty_response",
            provider=active_provider,
        )
    return msg
