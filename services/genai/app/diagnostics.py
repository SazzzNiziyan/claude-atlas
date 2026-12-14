"""
Sanitized AI provider connectivity and minimal inference/embedding verification.

Designed for authenticated internal diagnostics (`POST /v1/diagnostics/providers`)
so operators can verify OpenAI, OpenRouter, and Google Gemini from the deployed
GenAI service without exposing API keys, headers, or stack traces.
"""

from __future__ import annotations

import math
import time
from typing import Any, Literal

import httpx
from langchain_core.tools import tool
from pydantic import BaseModel, Field

from app.config import get_settings
from app.llm import (
    LLMProviderError,
    MissingLLMConfigError,
    StructuredOutputError,
    classify_provider_exception,
    get_chat_model,
    invoke_chat,
    invoke_structured_with_meta,
    stream_chat,
)
from app.rag.embeddings import (
    VECTOR_COLUMN_DIMENSIONS,
    MissingEmbeddingConfigError,
    get_live_embedder,
)

VerificationStatus = Literal[
    "VERIFIED",
    "PARTIALLY_VERIFIED",
    "FAILED",
    "NOT_CONFIGURED",
]


def _classify_http_status(status_code: int, body_text: str = "") -> str:
    lower = body_text.lower()
    if status_code in (401, 403):
        return "invalid_api_key"
    if status_code == 402 or "insufficient_quota" in lower or "credit" in lower:
        return "insufficient_quota"
    if status_code == 429:
        return "rate_limited"
    if status_code == 404:
        return "unsupported_model"
    if status_code >= 500:
        return "server_error"
    return "unknown_error"


def verify_openai_compatible_provider(
    *,
    provider: Literal["openai", "openrouter"],
    api_key: str,
    base_url: str,
    model: str,
    run_inference: bool = False,
    timeout_seconds: float = 10.0,
) -> dict[str, Any]:
    if not api_key.strip():
        return {
            "provider": provider,
            "model": model,
            "status": "NOT_CONFIGURED",
            "error_category": "missing_api_key",
            "http_status": None,
            "latency_ms": None,
            "model_listed": False,
            "inference_verified": False,
        }

    models_url = f"{base_url.rstrip('/')}/models"
    t0 = time.perf_counter()
    try:
        with httpx.Client(timeout=timeout_seconds) as client:
            resp = client.get(
                models_url,
                headers={"Authorization": f"Bearer {api_key.strip()}"},
            )
    except httpx.TimeoutException:
        return {
            "provider": provider,
            "model": model,
            "status": "FAILED",
            "error_category": "network_error",
            "http_status": None,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
            "model_listed": False,
            "inference_verified": False,
        }
    except Exception:
        return {
            "provider": provider,
            "model": model,
            "status": "FAILED",
            "error_category": "network_error",
            "http_status": None,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
            "model_listed": False,
            "inference_verified": False,
        }

    list_latency_ms = int((time.perf_counter() - t0) * 1000)
    if resp.status_code != 200:
        return {
            "provider": provider,
            "model": model,
            "status": "FAILED",
            "error_category": _classify_http_status(resp.status_code, resp.text[:300]),
            "http_status": resp.status_code,
            "latency_ms": list_latency_ms,
            "model_listed": False,
            "inference_verified": False,
        }

    try:
        payload = resp.json()
        ids = {str(m.get("id", "")) for m in (payload.get("data") or []) if isinstance(m, dict)}
        model_listed = model in ids if ids else False
    except Exception:
        model_listed = False

    if not run_inference:
        return {
            "provider": provider,
            "model": model,
            "status": "PARTIALLY_VERIFIED",
            "error_category": None,
            "http_status": resp.status_code,
            "latency_ms": list_latency_ms,
            "model_listed": model_listed,
            "inference_verified": False,
        }

    t1 = time.perf_counter()
    try:
        invoke_chat(
            model,
            [{"role": "user", "content": "Reply with OK."}],
            provider=provider,
            temperature=0.0,
            max_tokens=16,
        )
        return {
            "provider": provider,
            "model": model,
            "status": "VERIFIED",
            "error_category": None,
            "http_status": 200,
            "latency_ms": int((time.perf_counter() - t1) * 1000),
            "model_listed": model_listed,
            "inference_verified": True,
        }
    except LLMProviderError as exc:
        return {
            "provider": provider,
            "model": model,
            "status": "FAILED",
            "error_category": exc.category,
            "http_status": exc.status_code,
            "latency_ms": int((time.perf_counter() - t1) * 1000),
            "model_listed": model_listed,
            "inference_verified": False,
        }


def verify_gemini_embeddings(*, run_inference: bool = False) -> dict[str, Any]:
    settings = get_settings()
    if not settings.has_gemini:
        return {
            "provider": "gemini",
            "model": settings.embedding_model,
            "status": "NOT_CONFIGURED",
            "error_category": "missing_api_key",
            "http_status": None,
            "latency_ms": None,
            "dimensions": None,
            "inference_verified": False,
        }

    t0 = time.perf_counter()
    try:
        embedder = get_live_embedder()
        if not run_inference:
            # Metadata check via google-genai SDK without consuming embedding tokens
            model_info = embedder._client.models.get(model=settings.embedding_model)
            return {
                "provider": "gemini",
                "model": getattr(model_info, "name", settings.embedding_model),
                "status": "PARTIALLY_VERIFIED",
                "error_category": None,
                "http_status": 200,
                "latency_ms": int((time.perf_counter() - t0) * 1000),
                "dimensions": settings.embedding_dimensions,
                "inference_verified": False,
            }

        vec = embedder.embed_query("ping")
        l2_norm = round(math.sqrt(sum(v * v for v in vec)), 6)
        dims_ok = len(vec) == VECTOR_COLUMN_DIMENSIONS
        norm_ok = abs(l2_norm - 1.0) < 1e-4
        ok = dims_ok and norm_ok
        error_category = None
        if not dims_ok:
            error_category = "dimension_mismatch"
        elif not norm_ok:
            error_category = "normalization_failed"
        return {
            "provider": "gemini",
            "model": settings.embedding_model,
            "status": "VERIFIED" if ok else "FAILED",
            "error_category": error_category,
            "http_status": 200,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
            "dimensions": len(vec),
            "l2_norm": l2_norm,
            "normalized": norm_ok,
            "inference_verified": ok,
        }
    except MissingEmbeddingConfigError as exc:
        msg = str(exc).lower()
        return {
            "provider": "gemini",
            "model": settings.embedding_model,
            "status": "FAILED",
            "error_category": "dimension_mismatch" if "dimension" in msg else "configuration_error",
            "http_status": None,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
            "dimensions": None,
            "inference_verified": False,
        }
    except Exception as exc:
        category, status = classify_provider_exception(exc)
        return {
            "provider": "gemini",
            "model": settings.embedding_model,
            "status": "FAILED",
            "error_category": category,
            "http_status": status,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
            "dimensions": None,
            "inference_verified": False,
        }


def run_provider_diagnostics(
    *,
    providers: list[Literal["openai", "openrouter", "gemini"]] | None = None,
    run_inference: bool = False,
) -> dict[str, Any]:
    settings = get_settings()
    targets = providers or ["openai", "openrouter", "gemini"]
    results: dict[str, Any] = {}

    if "openai" in targets:
        results["openai"] = verify_openai_compatible_provider(
            provider="openai",
            api_key=settings.openai_api_key,
            base_url=settings.openai_base_url,
            model=settings.openai_model,
            run_inference=run_inference,
        )
    if "openrouter" in targets:
        results["openrouter"] = verify_openai_compatible_provider(
            provider="openrouter",
            api_key=settings.openrouter_api_key,
            base_url=settings.openrouter_base_url,
            model=settings.effective_openrouter_model,
            run_inference=run_inference,
        )
    if "gemini" in targets:
        results["gemini"] = verify_gemini_embeddings(run_inference=run_inference)

    return {
        "active_llm_provider": settings.llm_provider,
        "run_inference": run_inference,
        "results": results,
    }


class _CapabilityProbeItem(BaseModel):
    name: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1)
    score: int = Field(..., ge=0, le=100)


@tool
def lookup_test_item(item_id: str) -> str:
    """Deterministic local test tool for capability diagnostics."""
    return f"item:{item_id}:ok"


def run_structured_output_check() -> dict[str, Any]:
    t0 = time.perf_counter()
    try:
        parsed, attempts = invoke_structured_with_meta(
            None,
            [
                {
                    "role": "user",
                    "content": (
                        "Return a JSON object for a sample MCP tool with "
                        "name='Claude Atlas Probe', category='mcp', and score=95."
                    ),
                }
            ],
            _CapabilityProbeItem,
            max_validation_retries=1,
            temperature=0.0,
            max_tokens=256,
        )
        return {
            "status": "PASS",
            "validated": True,
            "parsed": parsed.model_dump(),
            "attempts": attempts,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }
    except StructuredOutputError as exc:
        return {
            "status": "FAIL",
            "validated": False,
            "error_category": "structured_output_invalid",
            "attempts": exc.attempts,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }
    except MissingLLMConfigError:
        return {
            "status": "FAIL",
            "validated": False,
            "error_category": "missing_api_key",
            "attempts": 0,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }
    except LLMProviderError as exc:
        return {
            "status": "FAIL",
            "validated": False,
            "error_category": exc.category,
            "attempts": 1,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }
    except Exception as exc:
        category, _ = classify_provider_exception(exc)
        return {
            "status": "FAIL",
            "validated": False,
            "error_category": category,
            "attempts": 1,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }


def run_tool_calling_check() -> dict[str, Any]:
    t0 = time.perf_counter()
    try:
        llm = get_chat_model(None, temperature=0.0, max_tokens=256)
        bound = llm.bind_tools([lookup_test_item])
        msg = bound.invoke(
            [
                {
                    "role": "user",
                    "content": "Call the lookup_test_item tool with item_id='atlas-probe-1'.",
                }
            ]
        )
        tool_calls = getattr(msg, "tool_calls", None) or []
        matching = [tc for tc in tool_calls if isinstance(tc, dict) and tc.get("name") == "lookup_test_item"]
        if not matching:
            return {
                "status": "FAIL",
                "error_category": "no_tool_call_returned",
                "latency_ms": int((time.perf_counter() - t0) * 1000),
            }
        args = matching[0].get("args")
        if not isinstance(args, dict) or not isinstance(args.get("item_id"), str) or not args["item_id"].strip():
            return {
                "status": "FAIL",
                "tool_name": "lookup_test_item",
                "error_category": "invalid_tool_arguments",
                "latency_ms": int((time.perf_counter() - t0) * 1000),
            }
        result = lookup_test_item.invoke({"item_id": args["item_id"]})
        return {
            "status": "PASS",
            "tool_name": "lookup_test_item",
            "arguments": {"item_id": args["item_id"]},
            "tool_result": result,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }
    except MissingLLMConfigError:
        return {
            "status": "FAIL",
            "error_category": "missing_api_key",
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }
    except Exception as exc:
        category, _ = classify_provider_exception(exc)
        return {
            "status": "FAIL",
            "error_category": category,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }


def run_streaming_check() -> dict[str, Any]:
    t0 = time.perf_counter()
    chunk_count = 0
    total_chars = 0
    try:
        for chunk in stream_chat(
            None,
            [{"role": "user", "content": "Count from 1 to 5 separated by spaces."}],
            temperature=0.0,
            max_tokens=64,
        ):
            chunk_count += 1
            total_chars += len(chunk)
        if chunk_count == 0 or total_chars == 0:
            return {
                "status": "FAIL",
                "chunk_count": chunk_count,
                "total_chars": total_chars,
                "error_category": "empty_stream",
                "latency_ms": int((time.perf_counter() - t0) * 1000),
            }
        return {
            "status": "PASS",
            "chunk_count": chunk_count,
            "total_chars": total_chars,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }
    except MissingLLMConfigError:
        return {
            "status": "FAIL",
            "chunk_count": chunk_count,
            "total_chars": total_chars,
            "error_category": "missing_api_key",
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }
    except LLMProviderError as exc:
        return {
            "status": "FAIL",
            "chunk_count": chunk_count,
            "total_chars": total_chars,
            "error_category": exc.category,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }
    except Exception as exc:
        category, _ = classify_provider_exception(exc)
        return {
            "status": "FAIL",
            "chunk_count": chunk_count,
            "total_chars": total_chars,
            "error_category": category,
            "latency_ms": int((time.perf_counter() - t0) * 1000),
        }


def run_capability_diagnostics(
    *,
    structured_output: bool = False,
    tool_calling: bool = False,
    streaming: bool = False,
) -> dict[str, Any]:
    settings = get_settings()
    checks: dict[str, Any] = {}
    if structured_output:
        checks["structured_output"] = run_structured_output_check()
    if tool_calling:
        checks["tool_calling"] = run_tool_calling_check()
    if streaming:
        checks["streaming"] = run_streaming_check()
    return {
        "active_llm_provider": settings.llm_provider,
        "model": (
            settings.openai_model
            if settings.llm_provider == "openai"
            else settings.effective_openrouter_model
        ),
        "checks": checks,
    }
