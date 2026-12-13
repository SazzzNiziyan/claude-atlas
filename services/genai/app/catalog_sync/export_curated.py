"""Copy a curated, size-bounded subset of the full catalogue into a production database.

The full catalogue (local/staging database) is never modified. The target receives
the best-ranked resources per type through the same idempotent upsert used by the
connectors, so re-running the export is safe and only changes what changed.

Ranking (per type): publisher evidence (official > community > unverified), then
installs, GitHub stars and Atlas Score. Only published resources with a description
and not flagged unavailable upstream are eligible.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Any

import psycopg
from psycopg.rows import dict_row

from app.catalog_sync.records import CatalogRecord, Evidence
from app.catalog_sync.store import CatalogStore, RunCounts

logger = logging.getLogger("claude_atlas.catalog_sync.export")

# Default quotas sized for a 500 MB free-tier database with headroom
# (~4 KB per resource including indexes, tags and provenance).
DEFAULT_QUOTAS: dict[str, int] = {"skill": 20_000, "mcp": 25_000, "plugin": 25_000}
BYTES_PER_ROW_FACTOR = 1.9  # row data -> on-disk footprint (indexes, tags, provenance)

ELIGIBLE = """
  t.canonical_key IS NOT NULL
  AND t.publication_status = 'published'
  AND length(btrim(t.description)) > 0
  AND t.availability_status NOT IN ('repository_unavailable', 'missing_from_source', 'unavailable')
"""
ORDER = """
  CASE t.publisher_verification WHEN 'official' THEN 0 WHEN 'community' THEN 1 ELSE 2 END,
  t.install_count DESC NULLS LAST, t.github_stars DESC NULLS LAST, t.atlas_score DESC, t.id
"""


@dataclass
class ExportPlan:
    tool_type: str
    eligible: int
    selected: int
    estimated_bytes: int


def plan(source_url: str, quotas: dict[str, int]) -> list[ExportPlan]:
    out: list[ExportPlan] = []
    with psycopg.connect(source_url, row_factory=dict_row, prepare_threshold=None) as conn, conn.cursor() as cur:
        for tool_type, quota in quotas.items():
            cur.execute(
                f"""
                SELECT count(*) AS eligible,
                       coalesce(sum(b) FILTER (WHERE rn <= %s), 0) AS bytes
                FROM (SELECT pg_column_size(t.*) AS b, row_number() OVER (ORDER BY {ORDER}) AS rn
                      FROM tools t WHERE t.tool_type = %s::tool_type AND {ELIGIBLE}) x
                """,
                (quota, tool_type),
            )
            row = cur.fetchone()
            out.append(ExportPlan(tool_type, row["eligible"], min(quota, row["eligible"]),
                                  int(row["bytes"] * BYTES_PER_ROW_FACTOR)))
    return out


def _record(row: dict[str, Any]) -> CatalogRecord:
    meta = dict(row.get("source_metadata") or {})
    dedupe = meta.pop("dedupe_key", None)
    tags = meta.pop("tags", None) or row.get("tags") or []
    return CatalogRecord(
        tool_type=row["tool_type"],
        canonical_key=row["canonical_key"],
        name=row["name"],
        description=row["description"],
        official_url=row["official_url"],
        external_id=row.get("external_id") or row["canonical_key"],
        repo_url=row.get("repo_url"),
        website_url=row.get("website_url"),
        docs_url=row.get("docs_url"),
        image_url=row.get("image_url"),
        publisher_name=row.get("publisher_name"),
        publisher_url=row.get("publisher_url"),
        publisher_avatar_url=row.get("publisher_avatar_url"),
        github_stars=row.get("github_stars"),
        install_count=row.get("install_count"),
        install_count_source=row.get("install_count_source"),
        upstream_updated_at=row["upstream_updated_at"].isoformat() if row.get("upstream_updated_at") else None,
        license_spdx=row.get("license_spdx"),
        install_command=row.get("install_command"),
        tags=list(tags)[:8],
        verification=row["publisher_verification"],
        evidence=[Evidence(e.get("type", ""), e.get("detail", ""), e.get("url"))
                  for e in (row.get("verification_evidence") or []) if isinstance(e, dict)],
        source_metadata=meta,
        dedupe_key=dedupe,
        available=row.get("availability_status") in (None, "available"),
    )


def export(source_url: str, target_url: str, quotas: dict[str, int], batch: int = 500) -> dict[str, RunCounts]:
    target = CatalogStore(target_url)
    results: dict[str, RunCounts] = {}
    source_ids: dict[str, str] = {}
    try:
        with psycopg.connect(source_url, row_factory=dict_row, prepare_threshold=None) as src:
            for tool_type, quota in quotas.items():
                counts = RunCounts()
                with src.cursor(name=f"export_{tool_type}") as cur:  # server-side cursor: streams rows
                    cur.execute(
                        f"""
                        SELECT t.*, s.name AS source_name, s.base_url AS source_base_url,
                               s.source_type::text AS source_type, s.provider_kind, s.trust_tier
                        FROM tools t LEFT JOIN sources s ON s.id = t.source_id
                        WHERE t.tool_type = %s::tool_type AND {ELIGIBLE}
                        ORDER BY {ORDER}
                        LIMIT %s
                        """,
                        (tool_type, quota),
                    )
                    while True:
                        rows = cur.fetchmany(batch)
                        if not rows:
                            break
                        by_source: dict[str, list[CatalogRecord]] = {}
                        for row in rows:
                            key = row.get("source_base_url") or "https://claude-atlas.local/catalog"
                            if key not in source_ids:
                                source_ids[key] = target.ensure_source(
                                    row.get("source_name") or "Claude Atlas catalogue", key,
                                    row.get("source_type") or "registry", row.get("provider_kind") or "json_api",
                                    int(row.get("trust_tier") or 1),
                                )
                            by_source.setdefault(key, []).append(_record(row))
                            counts.discovered += 1
                        for key, records in by_source.items():
                            target.upsert(records, source_ids[key], counts)
                        logger.info("export %s: %d/%d", tool_type, counts.discovered, quota)
                results[tool_type] = counts
    finally:
        target.close()
    return results
