"""
Chat-model access for the GenAI service supporting OpenRouter and OpenAI independently.

Every chat workflow obtains its model from `get_chat_model()` / `invoke_chat()`, so
provider selection, credentials, timeouts, retries, and error normalization are
configured in one place without silent cross-provider fallback.
"""

from __future__ import annotations

import json
import logging
import re
from collections.abc import Callable, Iterator
from typing import Any, Literal

from langchain_openai import ChatOpenAI
from pydantic import BaseModel, ValidationError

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


class StructuredOutputError(RuntimeError):
    """Raised when structured JSON extraction or Pydantic validation fails after retries."""

    def __init__(self, message: str, *, attempts: int, last_error: str) -> None:
        super().__init__(message)
        self.attempts = attempts
        self.last_error = last_error


def extract_json_object(raw_text: str) -> dict[str, Any]:
    """Safely extract a JSON object from raw model output (handles optional markdown fences)."""
    text = (raw_text or "").strip()
    if not text:
        raise ValueError("Model returned empty output instead of a JSON object.")

    fence_match = re.search(r"```(?:json)?\s*(\{[\s\S]*\})\s*```", text, flags=re.IGNORECASE)
    candidate = fence_match.group(1).strip() if fence_match else text

    if not candidate.startswith("{"):
        start = candidate.find("{")
        end = candidate.rfind("}")
        if start == -1 or end == -1 or end <= start:
            raise ValueError("No JSON object found in model output.")
        candidate = candidate[start : end + 1]

    parsed = json.loads(candidate)
    if not isinstance(parsed, dict):
        raise ValueError(f"Expected a JSON object, got {type(parsed).__name__}.")
    return parsed


def invoke_structured_with_meta[TModel: BaseModel](
    model: str | None,
    messages: list[dict[str, str]],
    schema: type[TModel],
    *,
    provider: ProviderName | None = None,
    max_validation_retries: int = 2,
    temperature: float = 0.0,
    max_tokens: int | None = None,
    invoke_fn: Callable[[list[dict[str, str]]], str] | None = None,
) -> tuple[TModel, int]:
    """
    Application-level structured-output adapter returning `(validated_model, attempts)`.
    """
    schema_json = json.dumps(schema.model_json_schema(), indent=2)
    schema_instruction = (
        "You MUST respond with a single valid JSON object matching this JSON Schema. "
        "Do not include markdown fences, explanations, or extra keys outside the schema.\n"
        f"JSON Schema:\n{schema_json}"
    )

    working_messages: list[dict[str, str]] = [
        {"role": "system", "content": schema_instruction},
        *[dict(m) for m in messages],
    ]

    last_error = "unknown validation error"
    total_attempts = max(1, max_validation_retries + 1)
    for attempt in range(1, total_attempts + 1):
        if invoke_fn is not None:
            raw_text = invoke_fn(working_messages)
        else:
            msg = invoke_chat(
                model,
                working_messages,
                provider=provider,
                temperature=temperature,
                max_tokens=max_tokens,
            )
            raw_text = msg.content if isinstance(msg.content, str) else str(msg.content or "")

        try:
            parsed = extract_json_object(raw_text)
            return schema.model_validate(parsed), attempt
        except (json.JSONDecodeError, ValueError, ValidationError) as exc:
            last_error = str(exc)[:400]
            if attempt >= total_attempts:
                break
            working_messages.append({"role": "assistant", "content": raw_text[:1000]})
            working_messages.append(
                {
                    "role": "user",
                    "content": (
                        "Your previous response failed JSON/schema validation with this error:\n"
                        f"{last_error}\n"
                        "Return ONLY a corrected valid JSON object matching the schema."
                    ),
                }
            )

    raise StructuredOutputError(
        f"Structured output validation failed after {total_attempts} attempt(s): {last_error}",
        attempts=total_attempts,
        last_error=last_error,
    )


def invoke_structured[TModel: BaseModel](
    model: str | None,
    messages: list[dict[str, str]],
    schema: type[TModel],
    *,
    provider: ProviderName | None = None,
    max_validation_retries: int = 2,
    temperature: float = 0.0,
    max_tokens: int | None = None,
    invoke_fn: Callable[[list[dict[str, str]]], str] | None = None,
) -> TModel:
    """Validate structured JSON output with bounded retries, returning the Pydantic model."""
    result, _attempts = invoke_structured_with_meta(
        model,
        messages,
        schema,
        provider=provider,
        max_validation_retries=max_validation_retries,
        temperature=temperature,
        max_tokens=max_tokens,
        invoke_fn=invoke_fn,
    )
    return result


def stream_chat(
    model: str | None,
    messages: list[dict[str, str]],
    *,
    provider: ProviderName | None = None,
    **kwargs: Any,
) -> Iterator[str]:
    """Stream text tokens from the configured chat model, normalizing provider errors."""
    active_provider = resolve_provider(provider)
    llm = get_chat_model(model, provider=active_provider, **kwargs)
    try:
        for chunk in llm.stream(messages):
            content = getattr(chunk, "content", "")
            text = content if isinstance(content, str) else str(content or "")
            if text:
                yield text
    except MissingLLMConfigError:
        raise
    except Exception as exc:
        category, status = classify_provider_exception(exc)
        logger.warning(
            "Chat stream failed (provider=%s, model=%s, category=%s, status=%s, type=%s)",
            active_provider,
            model,
            category,
            status,
            type(exc).__name__,
        )
        raise LLMProviderError(
            f"Chat stream failed (provider={active_provider}, category={category}, status={status or 'unknown'}).",
            category=category,
            status_code=status,
            provider=active_provider,
        ) from None
