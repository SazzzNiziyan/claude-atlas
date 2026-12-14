from __future__ import annotations

import logging
import time
import uuid
from typing import Any, Literal

import redis
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.config import get_settings
from app.db import get_db_connection
from app.diagnostics import run_capability_diagnostics, run_provider_diagnostics
from app.evals.runner import run_reproducible_evals
from app.graphs.assistant_graph import build_user_assistant_graph
from app.graphs.course_graph import build_course_recommendation_graph
from app.graphs.discovery_graph import build_discovery_graph, resume_discovery_approval
from app.llm import LLMProviderError, MissingLLMConfigError
from app.rag.embeddings import (
    EmbeddingProviderError,
    MissingEmbeddingConfigError,
    get_live_embedder,
)
from app.rag.ingestion import ingest_approved_document
from app.security.guardrails import (
    GuardrailViolation,
    is_internal_token_configured,
    verify_internal_service_token,
)
from app.sources.pipeline import sync_external_source
from app.sources.scheduler import (
    detect_broken_and_stale_resources,
    run_scheduled_source_refresh,
)
from app.youtube.discovery import (
    discover_youtube_videos,
    ingest_video_to_rag,
    recheck_video_availability,
)
from app.youtube.providers import extract_youtube_video_id

logger = logging.getLogger("claude_atlas.genai")

app = FastAPI(
    title="Claude Atlas GenAI Service",
    version="1.0.0",
    description="LangChain, LangGraph, pgvector RAG, Guardrails, Cost Optimization, and Evals API.",
)


@app.exception_handler(LLMProviderError)
@app.exception_handler(EmbeddingProviderError)
async def _provider_error_handler(_request: Request, exc: Exception) -> JSONResponse:
    """Upstream AI provider failed after bounded retries: 502 with a sanitized message
    (the exception text never includes credentials or provider response bodies)."""
    return JSONResponse(
        status_code=502,
        content={"detail": {"error": "UPSTREAM_PROVIDER_ERROR", "message": str(exc)}},
    )


_REDIS_CLIENT: Any | None = None
_REDIS_RETRY_AFTER = 0.0


def _get_redis_client() -> Any | None:
    """Shared Redis client for rate limiting and caching.

    Falls back to None (in-process limits) when Redis is unreachable, retrying at
    most every 30 seconds so an outage does not add a connect timeout to every request.
    """
    global _REDIS_CLIENT, _REDIS_RETRY_AFTER
    if _REDIS_CLIENT is not None:
        return _REDIS_CLIENT
    if time.monotonic() < _REDIS_RETRY_AFTER:
        return None
    try:
        client = redis.from_url(get_settings().redis_url, decode_responses=True, socket_connect_timeout=1)
        client.ping()
        _REDIS_CLIENT = client
        return client
    except Exception:
        _REDIS_RETRY_AFTER = time.monotonic() + 30
        logger.warning("Redis unavailable; using in-process rate limiting and cache.")
        return None


def require_internal_auth(authorization: str | None = Header(default=None)) -> None:
    token = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
    if not verify_internal_service_token(token):
        raise HTTPException(status_code=401, detail="Invalid or missing internal service token.")


if not is_internal_token_configured():
    logger.error(
        "INTERNAL_SERVICE_TOKEN is unset, too short, or a placeholder. "
        "All internal endpoints (including /v1/assistant/query) will reject requests."
    )


class AssistantQueryRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=8000)
    user_id: str | None = None
    # Computed server-side by the trusted web proxy (session id or client IP).
    rate_limit_key: str = Field(..., min_length=1, max_length=200)
    source_type_filter: str | None = None


class IngestDocumentRequest(BaseModel):
    source_type: Literal["sanity_tutorial", "tool_entry", "official_doc", "workflow", "youtube_video"]
    external_id: str = Field(..., min_length=1, max_length=200)
    slug: str = Field(..., min_length=1, max_length=160)
    title: str = Field(..., min_length=1, max_length=250)
    source_url: str = Field(..., min_length=8, max_length=500)
    content: str = Field(..., min_length=10, max_length=120000)
    is_approved: bool = True


class DiscoveryRunRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=300)
    candidate_url: str = Field(..., min_length=10, max_length=500)
    triggered_by_id: str | None = None


class DiscoveryResumeRequest(BaseModel):
    thread_id: str = Field(..., min_length=3, max_length=120)
    decision: Literal["approved", "rejected"]
    reviewer_id: str = Field(..., min_length=1, max_length=120)
    notes: str = Field(default="", max_length=1000)


class VideoDiscoveryRequest(BaseModel):
    query: str = Field(default="", max_length=250)
    youtube_url: str | None = Field(default=None, max_length=400)
    triggered_by_id: str | None = None
    persist: bool = True


class VideoRecheckRequest(BaseModel):
    youtube_url_or_id: str = Field(..., min_length=6, max_length=400)
    checked_by_id: str | None = None


class VideoRagIngestRequest(BaseModel):
    youtube_video_id: str = Field(..., min_length=6, max_length=32)
    slug: str = Field(..., min_length=2, max_length=160)
    title: str = Field(..., min_length=2, max_length=250)
    canonical_url: str = Field(..., min_length=12, max_length=400)
    description: str = Field(..., min_length=5, max_length=20000)
    why_useful: str = Field(..., min_length=5, max_length=2000)
    channel_name: str = Field(..., min_length=1, max_length=120)
    transcript_text: str | None = None


class SourceSyncRequest(BaseModel):
    base_url: str = Field(..., min_length=10, max_length=400)
    source_id: str | None = None
    triggered_by_id: str | None = None
    persist: bool = True


class VerifyLinksRequest(BaseModel):
    limit: int = Field(default=25, ge=1, le=200)
    stale_days: int = Field(default=30, ge=1, le=365)


class CatalogSyncRequest(BaseModel):
    source: Literal["mcp-registry", "smithery", "skills-sh", "plugin-marketplaces", "github-enrich", "all"] = "all"
    max_items: int | None = Field(default=None, ge=1, le=100000)
    triggered_by_id: str | None = None


class RefreshSourcesRequest(BaseModel):
    force: bool = False
    triggered_by_id: str | None = None


class ProviderDiagnosticsRequest(BaseModel):
    providers: list[Literal["openai", "openrouter", "gemini"]] | None = None
    run_inference: bool = False


class CapabilityDiagnosticsRequest(BaseModel):
    structured_output: bool = False
    tool_calling: bool = False
    streaming: bool = False


# Shared in-process discovery graph instance (uses PostgresSaver in production when configured)
_discovery_graph = build_discovery_graph()


@app.get("/health")
def health_check() -> dict[str, Any]:
    settings = get_settings()
    return {
        "status": "ok",
        "service": "claude-atlas-genai",
        "active_llm_provider": settings.llm_provider,
        "providers": {
            "openrouter_configured": settings.has_openrouter,
            "openai_configured": settings.has_openai,
            "gemini_embeddings_configured": settings.has_gemini,
            "chat_model": (
                settings.openai_model
                if settings.llm_provider == "openai"
                else settings.effective_openrouter_model
            ),
            "embedding_model": settings.embedding_model,
            "embedding_dimensions": settings.embedding_dimensions,
            "langsmith_configured": settings.has_langsmith,
            "youtube_api_configured": settings.has_youtube_api,
            "youtube_fallback_provider": "public_oembed_atom",
        },
    }


@app.get("/health/live")
def health_live() -> dict[str, Any]:
    return {"status": "ok", "service": "claude-atlas-genai"}


@app.get("/health/ready")
def health_ready() -> JSONResponse:
    db_ok = False
    db_latency_ms: int | None = None
    t0 = time.perf_counter()
    try:
        with get_db_connection() as conn, conn.cursor() as cur:
            cur.execute("SELECT 1")
            cur.fetchone()
        db_ok = True
        db_latency_ms = int((time.perf_counter() - t0) * 1000)
    except Exception:
        db_ok = False

    redis_ok = False
    try:
        client = _get_redis_client()
        if client is not None:
            client.ping()
            redis_ok = True
    except Exception:
        redis_ok = False

    settings = get_settings()
    payload = {
        "status": "ready" if db_ok else "not_ready",
        "service": "claude-atlas-genai",
        "checks": {
            "database": {"ok": db_ok, "latency_ms": db_latency_ms},
        },
        "optional": {
            "redis": {"ok": redis_ok, "fallback": "in_process"},
            "active_llm_provider": settings.llm_provider,
            "openrouter_configured": settings.has_openrouter,
            "openai_configured": settings.has_openai,
            "gemini_embeddings_configured": settings.has_gemini,
        },
    }
    return JSONResponse(status_code=200 if db_ok else 503, content=payload)


@app.post("/v1/diagnostics/providers", dependencies=[Depends(require_internal_auth)])
def diagnostics_providers(req: ProviderDiagnosticsRequest) -> dict[str, Any]:
    return run_provider_diagnostics(
        providers=req.providers,
        run_inference=req.run_inference,
    )


@app.post("/v1/diagnostics/capabilities", dependencies=[Depends(require_internal_auth)])
def diagnostics_capabilities(req: CapabilityDiagnosticsRequest) -> dict[str, Any]:
    return run_capability_diagnostics(
        structured_output=req.structured_output,
        tool_calling=req.tool_calling,
        streaming=req.streaming,
    )


@app.post("/v1/assistant/query", dependencies=[Depends(require_internal_auth)])
def assistant_query(req: AssistantQueryRequest) -> dict[str, Any]:
    graph = build_user_assistant_graph(redis_client=_get_redis_client())
    try:
        out = graph.invoke(
            {
                "query": req.query,
                "user_id": req.user_id,
                "rate_limit_key": req.rate_limit_key,
                "source_type_filter": req.source_type_filter,
            }
        )
        return out["rag_response"]
    except GuardrailViolation as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"rule": exc.rule_name, "message": exc.message},
        ) from exc
    except (MissingLLMConfigError, MissingEmbeddingConfigError) as exc:
        raise HTTPException(
            status_code=503,
            detail={"error": "SERVICE_NOT_CONFIGURED", "message": str(exc)},
        ) from exc


@app.post("/v1/rag/ingest", dependencies=[Depends(require_internal_auth)])
def rag_ingest(req: IngestDocumentRequest) -> dict[str, Any]:
    try:
        embedder = get_live_embedder()
        result = ingest_approved_document(
            source_type=req.source_type,
            external_id=req.external_id,
            slug=req.slug,
            title=req.title,
            source_url=req.source_url,
            content=req.content,
            embedder=embedder,
            is_approved=req.is_approved,
        )
        return result.__dict__
    except GuardrailViolation as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    except MissingEmbeddingConfigError as exc:
        raise HTTPException(
            status_code=503,
            detail={"error": "SERVICE_NOT_CONFIGURED", "message": str(exc)},
        ) from exc


@app.post("/v1/discovery/run", dependencies=[Depends(require_internal_auth)])
def trigger_discovery(req: DiscoveryRunRequest) -> dict[str, Any]:
    thread_id = f"disc-{uuid.uuid4()}"
    out = _discovery_graph.invoke(
        {
            "thread_id": thread_id,
            "query": req.query,
            "candidate_url": req.candidate_url,
            "triggered_by_id": req.triggered_by_id,
        },
        config={"configurable": {"thread_id": thread_id}},
    )
    return {
        "thread_id": thread_id,
        "status": "awaiting_approval" if "__interrupt__" in out else out.get("status"),
        "prepared_listing": out.get("prepared_listing"),
        "guardrail_report": out.get("guardrail_report"),
        "error": out.get("error"),
    }


@app.post("/v1/discovery/resume", dependencies=[Depends(require_internal_auth)])
def resume_discovery(req: DiscoveryResumeRequest) -> dict[str, Any]:
    out = resume_discovery_approval(
        _discovery_graph,
        thread_id=req.thread_id,
        decision=req.decision,
        reviewer_id=req.reviewer_id,
        notes=req.notes,
    )
    return {
        "thread_id": req.thread_id,
        "status": out.get("status"),
        "published_tool_slug": out.get("published_tool_slug"),
        "error": out.get("error"),
    }


@app.post("/v1/evals/run", dependencies=[Depends(require_internal_auth)])
def run_evals_endpoint(persist: bool = True) -> dict[str, Any]:
    results = run_reproducible_evals(persist_to_db=persist)
    return {
        "total": len(results),
        "passed": sum(1 for r in results if r.passed),
        "results": [r.__dict__ for r in results],
    }


@app.get("/v1/observability/summary", dependencies=[Depends(require_internal_auth)])
def observability_summary() -> dict[str, Any]:
    try:
        with get_db_connection() as conn, conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT
                        COUNT(*)::int AS total_requests,
                        COALESCE(SUM(input_tokens), 0)::int AS input_tokens,
                        COALESCE(SUM(output_tokens), 0)::int AS output_tokens,
                        COALESCE(SUM(cached_input_tokens), 0)::int AS cached_input_tokens,
                        COALESCE(SUM(estimated_cost_usd), 0)::float AS total_cost_usd,
                        COALESCE(SUM(CASE WHEN cache_hit THEN 1 ELSE 0 END), 0)::int AS cache_hits
                    FROM ai_usage
                    """
                )
                usage = cur.fetchone()
                cur.execute(
                    "SELECT event_type, severity, COUNT(*)::int AS count FROM guardrail_events GROUP BY event_type, severity"
                )
                guardrails = cur.fetchall()
                cur.execute(
                    "SELECT dataset_name, metric_name, score::float AS score, passed, created_at FROM evaluations ORDER BY created_at DESC LIMIT 10"
                )
                evals = cur.fetchall()
        return {"usage": usage, "guardrails": guardrails, "recent_evaluations": evals}
    except Exception as exc:
        logger.exception("observability_summary failed")
        raise HTTPException(status_code=503, detail="Database unavailable.") from exc


@app.post("/v1/videos/discover", dependencies=[Depends(require_internal_auth)])
def discover_videos_endpoint(req: VideoDiscoveryRequest) -> dict[str, Any]:
    try:
        if not req.query.strip() and not req.youtube_url:
            raise HTTPException(status_code=400, detail="Provide either query or youtube_url.")
        result = discover_youtube_videos(
            query=req.query,
            youtube_url=req.youtube_url,
            triggered_by_id=req.triggered_by_id,
            persist_to_db=req.persist,
        )
        return result.__dict__
    except GuardrailViolation as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@app.post("/v1/videos/recheck", dependencies=[Depends(require_internal_auth)])
def recheck_video_endpoint(req: VideoRecheckRequest) -> dict[str, Any]:
    try:
        vid = extract_youtube_video_id(req.youtube_url_or_id)
        return recheck_video_availability(vid, checked_by_id=req.checked_by_id)
    except GuardrailViolation as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@app.post("/v1/videos/ingest-rag", dependencies=[Depends(require_internal_auth)])
def ingest_video_rag_endpoint(req: VideoRagIngestRequest) -> dict[str, Any]:
    try:
        embedder = get_live_embedder()
        res = ingest_video_to_rag(
            youtube_video_id=req.youtube_video_id,
            slug=req.slug,
            title=req.title,
            canonical_url=req.canonical_url,
            description=req.description,
            why_useful=req.why_useful,
            channel_name=req.channel_name,
            embedder=embedder,
            transcript_text=req.transcript_text,
        )
        return res.__dict__
    except MissingEmbeddingConfigError as exc:
        raise HTTPException(
            status_code=503,
            detail={"error": "SERVICE_NOT_CONFIGURED", "message": str(exc)},
        ) from exc


@app.post("/v1/sources/sync", dependencies=[Depends(require_internal_auth)])
def sync_source_endpoint(req: SourceSyncRequest) -> dict[str, Any]:
    try:
        summary = sync_external_source(
            req.base_url,
            source_id=req.source_id,
            triggered_by_id=req.triggered_by_id,
            persist_to_db=req.persist,
        )
        return summary.__dict__
    except GuardrailViolation as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@app.post("/v1/sources/verify-links", dependencies=[Depends(require_internal_auth)])
def verify_links_endpoint(req: VerifyLinksRequest) -> dict[str, Any]:
    return detect_broken_and_stale_resources(stale_days=req.stale_days, limit=req.limit)


@app.post("/v1/sources/refresh-all", dependencies=[Depends(require_internal_auth)])
def refresh_all_sources_endpoint(req: RefreshSourcesRequest) -> dict[str, Any]:
    return run_scheduled_source_refresh(
        force=req.force,
        triggered_by_id=req.triggered_by_id,
    )


class CourseRecommendRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=400)
    experience_hint: str | None = None
    candidates: list[dict[str, Any]] = Field(default_factory=list, max_length=30)


@app.post("/v1/catalog/sync", dependencies=[Depends(require_internal_auth)], status_code=202)
def catalog_sync(req: CatalogSyncRequest) -> dict[str, Any]:
    """Queue a resumable catalogue sync on the worker (long-running; never run in-request)."""
    from app.workers.runner import enqueue_job

    client = _get_redis_client()
    if client is None:
        raise HTTPException(status_code=503, detail="Job queue (Redis) unavailable; catalogue sync not queued.")
    job_id = f"catalog-sync-{uuid.uuid4()}"
    enqueue_job(
        {"job_type": "catalog_sync", "job_id": job_id, "source": req.source, "max_items": req.max_items,
         "triggered_by_id": req.triggered_by_id},
        redis_client=client,
    )
    return {"queued": True, "job_id": job_id, "source": req.source}


@app.post("/v1/learn/recommend", dependencies=[Depends(require_internal_auth)])
def recommend_courses_endpoint(req: CourseRecommendRequest) -> dict[str, Any]:
    graph = build_course_recommendation_graph()
    out = graph.invoke(
        {
            "query": req.query,
            "experience_hint": req.experience_hint,
            "subject": "",
            "objective": "",
            "estimated_level": "intermediate",
            "candidates": req.candidates,
            "evaluated_candidates": [],
            "best_match": None,
            "alternatives": [],
            "explanation": "",
        }
    )
    return {
        "subject": out["subject"],
        "objective": out["objective"],
        "estimated_level": out["estimated_level"],
        "best_match": out["best_match"],
        "alternatives": out["alternatives"],
        "explanation": out["explanation"],
    }
