from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import Any

import httpx

from app.db import get_db_connection
from app.sources.pipeline import sync_external_source, verify_published_tool_links

FREQUENCY_INTERVALS: dict[str, timedelta] = {
    "daily": timedelta(days=1),
    "weekly": timedelta(days=7),
    "monthly": timedelta(days=30),
}


def is_source_due(
    frequency: str,
    last_fetched_at: datetime | None,
    now: datetime | None = None,
) -> bool:
    """Return True when a registered source schedule is due for refresh."""
    freq = (frequency or "weekly").lower()
    if freq == "manual":
        return False
    interval = FREQUENCY_INTERVALS.get(freq)
    if interval is None:
        return False
    if last_fetched_at is None:
        return True
    current = now or datetime.now(UTC)
    fetched = (
        last_fetched_at.replace(tzinfo=UTC)
        if last_fetched_at.tzinfo is None
        else last_fetched_at.astimezone(UTC)
    )
    return (current - fetched) >= interval


def run_scheduled_source_refresh(
    *,
    force: bool = False,
    triggered_by_id: str | None = None,
    client: httpx.Client | None = None,
) -> dict[str, Any]:
    """
    Idempotently refresh due external sources without stopping on single-source errors.
    All newly discovered items enter `review_queues` as 'pending' and never auto-publish.
    """
    with get_db_connection() as conn, conn.cursor() as cur:
        cur.execute(
            """
            SELECT id::text AS id, name, base_url, discovery_frequency, last_fetched_at
            FROM sources
            WHERE is_approved = true AND is_enabled = true
            ORDER BY trust_tier DESC, name ASC
            """
        )
        source_rows = cur.fetchall()

    checked_sources = len(source_rows)
    due_sources = 0
    synced_sources = 0
    failed_sources = 0
    results: list[dict[str, Any]] = []

    for src in source_rows:
        if not force and not is_source_due(src["discovery_frequency"], src["last_fetched_at"]):
            continue
        due_sources += 1
        try:
            summary = sync_external_source(
                src["base_url"],
                source_id=src["id"],
                triggered_by_id=triggered_by_id,
                client=client,
                persist_to_db=True,
            )
            synced_sources += 1
            results.append(
                {
                    "source_id": src["id"],
                    "source_name": src["name"],
                    "status": summary.access_status,
                    "discovered": summary.discovered_count,
                    "validated": summary.validated_count,
                    "imported": summary.imported_count,
                    "rejected": summary.rejected_count,
                    "duplicates": summary.duplicate_count,
                }
            )
        except Exception as exc:
            failed_sources += 1
            with get_db_connection() as err_conn, err_conn.cursor() as err_cur:
                err_cur.execute(
                    """
                    UPDATE sources
                    SET failed_count = failed_count + 1,
                        last_discovery_status = 'failed',
                        last_error = %s,
                        last_fetched_at = now()
                    WHERE id = %s::uuid
                    """,
                    (str(exc)[:500], src["id"]),
                )
                err_conn.commit()
            results.append(
                {
                    "source_id": src["id"],
                    "source_name": src["name"],
                    "status": "failed",
                    "error": str(exc)[:300],
                }
            )

    return {
        "checked_sources": checked_sources,
        "due_sources": due_sources,
        "synced_sources": synced_sources,
        "failed_sources": failed_sources,
        "results": results,
    }


def detect_broken_and_stale_resources(
    *,
    stale_days: int = 30,
    limit: int = 50,
    client: httpx.Client | None = None,
) -> dict[str, Any]:
    """
    Verify published resource URLs via SSRF-guarded HTTP checks and recompute
    per-source `broken_links_count` and `outdated_count`.
    """
    link_report = verify_published_tool_links(limit=limit, client=client)

    with get_db_connection() as conn, conn.cursor() as cur:
        cur.execute(
            """
            UPDATE sources s
            SET broken_links_count = COALESCE(stats.broken, 0),
                outdated_count = COALESCE(stats.outdated, 0)
            FROM (
                SELECT
                    source_id,
                    COUNT(*) FILTER (WHERE availability_status = 'unavailable')::int AS broken,
                    COUNT(*) FILTER (
                        WHERE verified_at IS NULL
                           OR verified_at < (now() - make_interval(days => %s))
                    )::int AS outdated
                FROM tools
                WHERE publication_status = 'published' AND source_id IS NOT NULL
                GROUP BY source_id
            ) AS stats
            WHERE s.id = stats.source_id
            """,
            (max(1, int(stale_days)),),
        )
        sources_updated = cur.rowcount or 0
        cur.execute(
            """
            SELECT
                COALESCE(SUM(broken_links_count), 0)::int AS total_broken,
                COALESCE(SUM(outdated_count), 0)::int AS total_outdated
            FROM sources
            """
        )
        agg = cur.fetchone() or {"total_broken": 0, "total_outdated": 0}
        conn.commit()

    return {
        "checked": link_report["checked"],
        "unavailable": link_report["unavailable"],
        "sources_updated": sources_updated,
        "total_broken_links": agg["total_broken"],
        "total_outdated": agg["total_outdated"],
    }
