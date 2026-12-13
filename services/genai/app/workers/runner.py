from __future__ import annotations

import json
import logging
import signal
import sys
from typing import Any

import redis

from app.config import get_settings
from app.db import get_db_connection
from app.graphs.discovery_graph import build_discovery_graph
from app.rag.embeddings import get_live_embedder
from app.rag.ingestion import ingest_approved_document
from app.sources.pipeline import sync_external_source
from app.sources.scheduler import (
    detect_broken_and_stale_resources,
    run_scheduled_source_refresh,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [worker] %(levelname)s %(message)s")
logger = logging.getLogger("claude_atlas.worker")

QUEUE_KEY = "atlas:jobs:queue"
DLQ_KEY = "atlas:jobs:dlq"
IDEMPOTENCY_PREFIX = "atlas:jobs:done:"


def process_job_payload(payload: dict[str, Any], redis_client: Any | None = None) -> dict[str, Any]:
    """
    Idempotent, recoverable job processor for background discovery & RAG indexing.
    """
    job_id = str(payload.get("job_id") or "")
    job_type = payload.get("job_type")

    if job_id and redis_client is not None and redis_client.get(f"{IDEMPOTENCY_PREFIX}{job_id}"):
            logger.info("Skipping duplicate already-processed job_id=%s", job_id)
            return {"status": "skipped_duplicate", "job_id": job_id}

    if job_type == "discovery_run":
        graph = build_discovery_graph()
        thread_id = str(payload["thread_id"])
        result = graph.invoke(
            {
                "run_id": payload.get("run_id"),
                "thread_id": thread_id,
                "query": payload.get("query", ""),
                "candidate_url": payload["candidate_url"],
                "triggered_by_id": payload.get("triggered_by_id"),
            },
            config={"configurable": {"thread_id": thread_id}},
        )
        outcome = {"status": "awaiting_approval" if "__interrupt__" in result else result.get("status", "unknown")}
    elif job_type == "rag_index_document":
        embedder = get_live_embedder()
        res = ingest_approved_document(
            source_type=payload["source_type"],
            external_id=payload["external_id"],
            slug=payload["slug"],
            title=payload["title"],
            source_url=payload["source_url"],
            content=payload["content"],
            embedder=embedder,
            metadata=payload.get("metadata"),
            is_approved=bool(payload.get("is_approved", True)),
        )
        outcome = {"status": "indexed", "document_id": res.document_id, "chunks": res.chunks_indexed}
    elif job_type == "source_sync":
        summary = sync_external_source(
            payload["base_url"],
            source_id=payload.get("source_id"),
            triggered_by_id=payload.get("triggered_by_id"),
            persist_to_db=bool(payload.get("persist_to_db", True)),
        )
        outcome = {
            "status": summary.access_status,
            "source_name": summary.source_name,
            "discovered": summary.discovered_count,
            "validated": summary.validated_count,
            "imported": summary.imported_count,
            "rejected": summary.rejected_count,
        }
    elif job_type == "verify_links":
        outcome = detect_broken_and_stale_resources(
            stale_days=int(payload.get("stale_days", 30)),
            limit=int(payload.get("limit", 50)),
        )
    elif job_type == "catalog_sync":
        outcome = run_catalog_sync_job(payload)
    elif job_type == "scheduled_refresh":
        outcome = run_scheduled_source_refresh(
            force=bool(payload.get("force", False)),
            triggered_by_id=payload.get("triggered_by_id"),
        )
    else:
        raise ValueError(f"Unsupported job_type: {job_type}")

    if job_id and redis_client is not None:
        redis_client.setex(f"{IDEMPOTENCY_PREFIX}{job_id}", 86400, json.dumps(outcome))

    return outcome


CATALOG_SOURCES = ("mcp-registry", "smithery", "skills-sh", "plugin-marketplaces", "github-enrich")
CATALOG_SCHEDULE_KEY = "atlas:catalog_sync:scheduled"


def run_catalog_sync_job(payload: dict[str, Any]) -> dict[str, Any]:
    """Run catalogue connectors (resumable) then ask the web app to reindex Marketly."""
    import os

    import httpx

    from app.catalog_sync import cli as catalog_cli

    source = payload.get("source", "all")
    if source != "all" and source not in CATALOG_SOURCES:
        raise ValueError(f"Unknown catalogue source: {source}")
    max_items = payload.get("max_items")
    sources = list(CATALOG_SOURCES) if source == "all" else [source]
    codes = {s: catalog_cli.run(s, int(max_items) if max_items else None, reset=False) for s in sources}

    reindex: dict[str, Any] = {"status": "skipped"}
    web_url = os.environ.get("WEB_INTERNAL_URL", "http://web:3000").rstrip("/")
    token = get_settings().internal_service_token
    if token:
        try:
            resp = httpx.post(
                f"{web_url}/api/internal/marketly-reindex",
                headers={"Authorization": f"Bearer {token}"},
                timeout=900,
            )
            reindex = {"status": resp.status_code}
        except httpx.HTTPError as exc:
            reindex = {"status": "error", "error": type(exc).__name__}
    return {"sources": codes, "reindex": reindex}


def maybe_schedule_catalog_sync(client: Any) -> None:
    """Enqueue a full catalogue sync every CATALOG_SYNC_INTERVAL_HOURS (disabled when unset/0)."""
    import os

    try:
        hours = float(os.environ.get("CATALOG_SYNC_INTERVAL_HOURS", "0") or 0)
    except ValueError:
        hours = 0
    if hours <= 0:
        return
    # SET NX with TTL: only one enqueue per interval across all worker replicas.
    if client.set(CATALOG_SCHEDULE_KEY, "1", nx=True, ex=int(hours * 3600)):
        enqueue_job({"job_type": "catalog_sync", "source": "all"}, redis_client=client)
        logger.info("Scheduled catalogue sync enqueued (every %.1fh)", hours)


def enqueue_job(payload: dict[str, Any], redis_client: Any | None = None) -> None:
    client = redis_client or redis.from_url(get_settings().redis_url, decode_responses=True)
    client.rpush(QUEUE_KEY, json.dumps(payload))


def run_worker_loop() -> None:
    settings = get_settings()
    client = redis.from_url(settings.redis_url, decode_responses=True)
    running = True

    def _stop(_sig: int, _frame: Any) -> None:
        nonlocal running
        logger.info("Shutdown signal received; draining...")
        running = False

    signal.signal(signal.SIGTERM, _stop)
    signal.signal(signal.SIGINT, _stop)
    logger.info("Claude Atlas Redis worker listening on %s", QUEUE_KEY)

    while running:
        maybe_schedule_catalog_sync(client)
        item = client.blpop(QUEUE_KEY, timeout=5)
        if not item:
            continue
        _, raw_payload = item
        try:
            payload = json.loads(raw_payload)
            result = process_job_payload(payload, redis_client=client)
            logger.info("Processed job=%s result=%s", payload.get("job_id"), result)
        except Exception as exc:
            logger.exception("Job failed, moving to DLQ: %s", exc)
            client.rpush(DLQ_KEY, json.dumps({"raw": raw_payload, "error": str(exc)}))
            try:
                payload = json.loads(raw_payload)
                if payload.get("run_id"):
                    with get_db_connection() as conn:
                        with conn.cursor() as cur:
                            cur.execute(
                                "UPDATE discovery_runs SET status = 'failed', error_message = %s WHERE id = %s::uuid",
                                (str(exc)[:500], payload["run_id"]),
                            )
                        conn.commit()
            except Exception:
                pass


if __name__ == "__main__":
    run_worker_loop()
    sys.exit(0)
