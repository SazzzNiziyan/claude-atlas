from __future__ import annotations

from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient

from app.main import app
from app.rag.ingestion import (
    IngestionResult,
    format_resource_rag_document,
    ingest_verified_catalog_to_rag,
)
from app.rag.pipeline import answer_with_rag
from app.sources.pipeline import SourceSyncSummary
from app.sources.scheduler import is_source_due
from app.workers.runner import process_job_payload


def test_is_source_due_respects_schedule_intervals():
    now = datetime(2026, 12, 12, 12, 0, tzinfo=UTC)
    assert is_source_due("manual", None, now=now) is False
    assert is_source_due("daily", None, now=now) is True
    assert is_source_due("daily", now - timedelta(hours=12), now=now) is False
    assert is_source_due("daily", now - timedelta(hours=25), now=now) is True
    assert is_source_due("weekly", now - timedelta(days=3), now=now) is False
    assert is_source_due("weekly", now - timedelta(days=8), now=now) is True
    assert is_source_due("monthly", now - timedelta(days=31), now=now) is True


def test_worker_dispatches_source_sync_verify_links_and_scheduled_refresh(monkeypatch):
    class FakeRedis:
        def __init__(self) -> None:
            self.store: dict[str, str] = {}

        def get(self, key: str) -> str | None:
            return self.store.get(key)

        def setex(self, key: str, _ttl: int, val: str) -> None:
            self.store[key] = val

    monkeypatch.setattr(
        "app.workers.runner.sync_external_source",
        lambda base_url, **_kw: SourceSyncSummary(
            source_id="src-1",
            source_name="Smithery",
            base_url=base_url,
            access_status="partial",
            discovered_count=10,
            imported_count=8,
            duplicate_count=2,
            total_available_estimate=100,
            inaccessible_sections=[],
            validated_count=10,
            rejected_count=0,
        ),
    )
    monkeypatch.setattr(
        "app.workers.runner.detect_broken_and_stale_resources",
        lambda stale_days=30, limit=50: {
            "checked": limit,
            "unavailable": 1,
            "sources_updated": 2,
            "total_broken_links": 1,
            "total_outdated": 0,
        },
    )
    monkeypatch.setattr(
        "app.workers.runner.run_scheduled_source_refresh",
        lambda force=False, **_kw: {
            "checked_sources": 13,
            "due_sources": 4 if not force else 13,
            "synced_sources": 4,
            "failed_sources": 0,
            "results": [],
        },
    )

    redis_fake = FakeRedis()
    sync_out = process_job_payload(
        {"job_id": "job-sync-1", "job_type": "source_sync", "base_url": "https://smithery.ai/"},
        redis_client=redis_fake,
    )
    assert sync_out["discovered"] == 10
    # Second execution with same job_id skips cleanly via Redis idempotency key.
    cached_out = process_job_payload(
        {"job_id": "job-sync-1", "job_type": "source_sync", "base_url": "https://smithery.ai/"},
        redis_client=redis_fake,
    )
    assert cached_out == {"status": "skipped_duplicate", "job_id": "job-sync-1"}

    links_out = process_job_payload(
        {"job_id": "job-links-1", "job_type": "verify_links", "limit": 15},
        redis_client=redis_fake,
    )
    assert links_out["checked"] == 15
    assert links_out["unavailable"] == 1

    refresh_out = process_job_payload(
        {"job_id": "job-refresh-1", "job_type": "scheduled_refresh", "force": False},
        redis_client=redis_fake,
    )
    assert refresh_out["checked_sources"] == 13
    assert refresh_out["synced_sources"] == 4


def test_refresh_all_and_verify_links_endpoints_require_internal_auth():
    client = TestClient(app)
    assert client.post("/v1/sources/refresh-all", json={"force": False}).status_code == 401
    assert client.post("/v1/sources/verify-links", json={"limit": 10}).status_code == 401


def test_format_and_ingest_verified_catalog_to_rag(monkeypatch):
    doc = format_resource_rag_document(
        {
            "slug": "gh-anthropics-claude-agent-sdk-typescript",
            "name": "claude-agent-sdk-typescript",
            "tool_type": "sdk",
            "source_name": "GitHub Org: anthropics",
            "official_url": "https://github.com/anthropics/claude-agent-sdk-typescript",
            "origin_kind": "official_anthropic",
            "license_spdx": "MIT",
            "tagline": "Official Anthropic Claude Agent SDK for TypeScript",
            "description": "TypeScript SDK for building Claude Code agents.",
        }
    )
    assert "License: MIT" in doc
    assert "Origin: official_anthropic" in doc
    assert "Repository:" not in doc  # optional metadata is omitted rather than fabricated

    class DummyEmbedder:
        def embed_documents(self, texts: list[str]) -> list[list[float]]:
            return [[0.0] * 1536 for _ in texts]

        def embed_query(self, _text: str) -> list[float]:
            return [0.0] * 1536

    calls: list[dict] = []

    def fake_ingest(**kwargs):
        calls.append(kwargs)
        reused = len(calls) > 1
        return IngestionResult(
            document_id=f"doc-{len(calls)}",
            slug=kwargs["slug"],
            chunks_indexed=0 if reused else 2,
            reused_existing_embeddings=reused,
        )

    monkeypatch.setattr("app.rag.ingestion.ingest_approved_document", fake_ingest)
    summary = ingest_verified_catalog_to_rag(
        [
            {
                "slug": "mcp-official-filesystem",
                "name": "filesystem",
                "tool_type": "mcp",
                "source_name": "GitHub: modelcontextprotocol/servers",
                "official_url": "https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem",
            },
            {
                "slug": "plugin-context7",
                "name": "context7",
                "tool_type": "plugin",
                "source_name": "GitHub: anthropics/claude-plugins-official",
                "official_url": "https://42crunch.com",
            },
            {
                "slug": "",
                "name": "invalid",
                "official_url": "",
            },
        ],
        DummyEmbedder(),  # type: ignore[arg-type]
    )
    assert summary["ingested"] == 1
    assert summary["reused"] == 1
    assert summary["skipped"] == 1
    assert summary["chunks_indexed"] == 2


def test_rag_empty_retrieval_returns_honest_not_found():
    resp = answer_with_rag("unindexed private enterprise tool xyz", retriever_fn=lambda _q: [])
    assert resp.citations == []
    assert "could not find" in resp.answer.lower()
    assert "no_approved_context" in resp.guardrail_flags
