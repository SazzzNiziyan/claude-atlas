"""Database persistence for catalogue sync: runs, checkpoints and safe upserts."""
from __future__ import annotations

import json
import logging
from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass, field
from typing import Any

import psycopg
from psycopg.rows import dict_row

from app.catalog_sync.http import redact
from app.catalog_sync.records import LEGACY_CATEGORY, CatalogRecord, normalize_repo_url

logger = logging.getLogger("claude_atlas.catalog_sync.store")

# Columns refreshed from the source on every sync (editorial/community columns are never touched).
SYNCED_FIELDS = (
    "name",
    "tagline",
    "description",
    "official_url",
    "repo_url",
    "website_url",
    "docs_url",
    "image_url",
    "publisher_name",
    "publisher_url",
    "publisher_avatar_url",
    "github_stars",
    "install_count",
    "install_count_source",
    "upstream_updated_at",
    "license_spdx",
    "install_command",
    "publisher_verification",
)


# Filled by enrichment or other sources; a sync without a value must not erase them.
ENRICHMENT_OWNED = (
    "github_stars", "license_spdx", "upstream_updated_at", "publisher_avatar_url", "image_url",
    "install_count", "install_count_source", "website_url", "docs_url", "repo_url",
)


@dataclass
class RunCounts:
    discovered: int = 0
    inserted: int = 0
    updated: int = 0
    unchanged: int = 0
    duplicate: int = 0
    rejected: int = 0
    failed: int = 0
    reasons: Counter = field(default_factory=Counter)

    def reject(self, reason: str) -> None:
        self.rejected += 1
        self.reasons[f"rejected:{reason}"] += 1

    def fail(self, reason: str) -> None:
        self.failed += 1
        self.reasons[f"failed:{reason}"] += 1


class CatalogStore:
    def __init__(self, database_url: str) -> None:
        if not database_url:
            raise RuntimeError("DATABASE_URL is required for catalogue sync.")
        # prepare_threshold=None: no server-side prepared statements, so transaction-mode
        # poolers (Supabase :6543, Neon -pooler, PgBouncer) work too.
        self.conn = psycopg.connect(database_url, row_factory=dict_row, autocommit=False, prepare_threshold=None)
        self._categories: dict[str, str] = {}

    def close(self) -> None:
        self.conn.close()

    # -- sources / runs / checkpoints ----------------------------------------
    def ensure_source(self, name: str, base_url: str, source_type: str, provider_kind: str, trust_tier: int) -> str:
        with self.conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO sources (name, base_url, source_type, is_approved, is_enabled, provider_kind,
                                     access_status, trust_tier, discovery_frequency)
                VALUES (%s, %s, %s::source_type, true, true, %s, 'partial', %s, 'daily')
                ON CONFLICT (base_url) DO UPDATE SET provider_kind = EXCLUDED.provider_kind
                RETURNING id::text AS id
                """,
                (name, base_url, source_type, provider_kind, trust_tier),
            )
            row = cur.fetchone()
        self.conn.commit()
        return row["id"]

    def start_run(self, source_key: str) -> str:
        with self.conn.cursor() as cur:
            cur.execute(
                "INSERT INTO catalog_sync_runs (source_key) VALUES (%s) RETURNING id::text AS id, started_at",
                (source_key,),
            )
            row = cur.fetchone()
        self.conn.commit()
        self._run_started_at = row["started_at"]
        return row["id"]

    def finish_run(self, run_id: str, status: str, counts: RunCounts, notes: dict[str, Any], error: str | None = None) -> None:
        notes = {**notes, "reasons": dict(counts.reasons)}
        with self.conn.cursor() as cur:
            cur.execute(
                """
                UPDATE catalog_sync_runs SET status = %s, finished_at = now(),
                  discovered_count = %s, inserted_count = %s, updated_count = %s, unchanged_count = %s,
                  duplicate_count = %s, rejected_count = %s, failed_count = %s, notes = %s::jsonb, error = %s
                WHERE id = %s::uuid
                """,
                (
                    status, counts.discovered, counts.inserted, counts.updated, counts.unchanged,
                    counts.duplicate, counts.rejected, counts.failed, json.dumps(notes),
                    redact(error) if error else None, run_id,
                ),
            )
        self.conn.commit()

    def update_source_stats(self, source_id: str, counts: RunCounts, status: str, estimate: int | None, gaps: list[str]) -> None:
        with self.conn.cursor() as cur:
            cur.execute(
                """
                UPDATE sources SET discovered_count = %s, imported_count =
                    (SELECT count(*) FROM tool_source_provenance p WHERE p.source_id = sources.id),
                  rejected_count = %s, failed_count = %s, last_discovery_status = %s,
                  access_status = %s, total_available_estimate = %s, inaccessible_sections = %s::jsonb,
                  last_successful_sync_at = CASE WHEN %s IN ('completed','partial') THEN now() ELSE last_successful_sync_at END
                WHERE id = %s::uuid
                """,
                (
                    counts.discovered, counts.rejected, counts.failed, status,
                    "complete" if status == "completed" and not gaps else "partial",
                    estimate, json.dumps(gaps), status, source_id,
                ),
            )
        self.conn.commit()

    def get_checkpoint(self, source_key: str) -> dict[str, Any]:
        with self.conn.cursor() as cur:
            cur.execute("SELECT cursor FROM catalog_sync_checkpoints WHERE source_key = %s", (source_key,))
            row = cur.fetchone()
        return dict(row["cursor"]) if row else {}

    def save_checkpoint(self, source_key: str, cursor: dict[str, Any]) -> None:
        with self.conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO catalog_sync_checkpoints (source_key, cursor, updated_at) VALUES (%s, %s::jsonb, now())
                ON CONFLICT (source_key) DO UPDATE SET cursor = EXCLUDED.cursor, updated_at = now()
                """,
                (source_key, json.dumps(cursor)),
            )
        self.conn.commit()

    def clear_checkpoint(self, source_key: str) -> None:
        with self.conn.cursor() as cur:
            cur.execute("DELETE FROM catalog_sync_checkpoints WHERE source_key = %s", (source_key,))
        self.conn.commit()

    def category_id(self, tool_type: str) -> str:
        slug = LEGACY_CATEGORY[tool_type]
        if slug not in self._categories:
            with self.conn.cursor() as cur:
                cur.execute("SELECT id::text AS id FROM categories WHERE slug = %s", (slug,))
                row = cur.fetchone()
            if not row:
                raise RuntimeError(f"Category {slug!r} missing; run the web seed first.")
            self._categories[slug] = row["id"]
        return self._categories[slug]

    # -- upsert -----------------------------------------------------------
    def upsert(self, records: Iterable[CatalogRecord], source_id: str, counts: RunCounts) -> None:
        """Upsert a batch in one transaction (a failing record is skipped, not fatal)."""
        for rec in records:
            try:
                with self.conn.transaction():
                    self._upsert_one(rec, source_id, counts)
            except psycopg.Error as exc:
                logger.warning("upsert failed for %s: %s", rec.canonical_key, redact(str(exc))[:300])
                counts.fail("db_error")
        self.conn.commit()

    def _values(self, rec: CatalogRecord) -> dict[str, Any]:
        return {k: strip_nul(v) for k, v in self._raw_values(rec).items()}

    def _raw_values(self, rec: CatalogRecord) -> dict[str, Any]:
        return {
            "name": rec.name[:300],
            "tagline": rec.tagline,
            "description": rec.description[:5000],
            "official_url": rec.official_url,
            "repo_url": rec.repo_url,
            "website_url": rec.website_url,
            "docs_url": rec.docs_url,
            "image_url": rec.image_url,
            "publisher_name": rec.publisher_name,
            "publisher_url": rec.publisher_url,
            "publisher_avatar_url": rec.publisher_avatar_url,
            "github_stars": rec.github_stars,
            "install_count": rec.install_count,
            "install_count_source": rec.install_count_source,
            "upstream_updated_at": rec.upstream_updated_at,
            "license_spdx": rec.license_spdx,
            "install_command": rec.install_command,
            "publisher_verification": rec.verification,
        }

    def _upsert_one(self, rec: CatalogRecord, source_id: str, counts: RunCounts) -> None:
        cur = self.conn.cursor()
        values = self._values(rec)
        cur.execute("SELECT * FROM tools WHERE canonical_key = %s", (rec.canonical_key,))
        row = cur.fetchone()

        if row is None and rec.legacy_external_ids:
            # Adopt a pre-existing seeded row for the same resource instead of duplicating it.
            cur.execute(
                """
                SELECT * FROM tools WHERE canonical_key IS NULL AND tool_type = %s::tool_type
                  AND lower(external_id) = ANY(%s)
                  AND (lower(rtrim(coalesce(repo_url, official_url), '/')) LIKE %s OR %s::text IS NULL)
                LIMIT 1
                """,
                (
                    rec.tool_type,
                    [x.lower() for x in rec.legacy_external_ids],
                    (normalize_repo_url(rec.repo_url) or "") + "%",
                    normalize_repo_url(rec.repo_url),
                ),
            )
            row = cur.fetchone()

        if row is None and rec.dedupe_key:
            cur.execute(
                "SELECT * FROM tools WHERE source_metadata ? 'dedupe_key' AND source_metadata->>'dedupe_key' = %s"
                " AND canonical_key <> %s LIMIT 1",
                (rec.dedupe_key, rec.canonical_key),
            )
            dup = cur.fetchone()
            if dup is not None:
                self._merge_duplicate(cur, dup, rec, source_id)
                counts.duplicate += 1
                return

        metadata = strip_nul({**rec.source_metadata, "dedupe_key": rec.dedupe_key, "tags": rec.tags})
        evidence = json.dumps(strip_nul([e.as_dict() for e in rec.evidence]))
        publishable = bool(rec.description.strip())

        if row is None:
            cur.execute(
                """
                INSERT INTO tools (
                  slug, external_id, name, tool_type, tagline, description, category_id, source_id,
                  website_url, official_url, repo_url, docs_url, pricing_model, verification_status,
                  publication_status, is_official, origin_kind, license_spdx, difficulty, popularity_score,
                  install_command, evidence_summary, verified_at, discovered_at, canonical_key, image_url,
                  publisher_name, publisher_url, publisher_avatar_url, github_stars, install_count,
                  install_count_source, upstream_updated_at, publisher_verification, verification_evidence,
                  source_metadata, availability_status, last_seen_at
                ) VALUES (
                  %(slug)s, %(external_id)s, %(name)s, %(tool_type)s::tool_type, %(tagline)s, %(description)s,
                  %(category_id)s::uuid, %(source_id)s::uuid, %(website_url)s, %(official_url)s, %(repo_url)s,
                  %(docs_url)s, 'open_source', 'verified', %(publication)s::publication_status, %(is_official)s,
                  %(origin)s::resource_origin_kind, %(license_spdx)s, 'intermediate', 0, %(install_command)s,
                  %(evidence_summary)s, now(), now(), %(canonical_key)s, %(image_url)s, %(publisher_name)s,
                  %(publisher_url)s, %(publisher_avatar_url)s, %(github_stars)s, %(install_count)s,
                  %(install_count_source)s, %(upstream_updated_at)s, %(publisher_verification)s,
                  %(evidence)s::jsonb, %(metadata)s::jsonb, %(availability)s, now()
                ) RETURNING id::text AS id
                """,
                {
                    **values,
                    "slug": rec.slug,
                    "external_id": rec.external_id[:300],
                    "tool_type": rec.tool_type,
                    "category_id": self.category_id(rec.tool_type),
                    "source_id": source_id,
                    "publication": "published" if publishable else "draft",
                    "is_official": rec.verification == "official",
                    "origin": "official_anthropic"
                    if rec.verification == "official" and (rec.publisher_name or "").lower() in ("anthropics", "anthropic")
                    else ("third_party" if rec.verification == "official" else "community"),
                    "evidence_summary": "; ".join(e.detail for e in rec.evidence)[:500] or None,
                    "canonical_key": rec.canonical_key,
                    "evidence": evidence,
                    "metadata": json.dumps(metadata),
                    "availability": "available" if rec.available else "unavailable",
                },
            )
            tool_id = cur.fetchone()["id"]
            counts.inserted += 1
        else:
            tool_id = str(row["id"])
            # Keep values another step supplied (enrichment, other sources) when this source has none.
            for k in ENRICHMENT_OWNED:
                if values.get(k) is None and row.get(k) is not None:
                    values[k] = row[k]
            # Keep an evidence-based upgrade made by GitHub enrichment.
            prior_evidence = row.get("verification_evidence") or []
            if (
                rec.verification == "community"
                and row.get("publisher_verification") == "official"
                and any(e.get("type") == "github_verified_org" for e in prior_evidence)
            ):
                values["publisher_verification"] = "official"
                evidence = json.dumps([e.as_dict() for e in rec.evidence] + [
                    e for e in prior_evidence if e.get("type") == "github_verified_org"
                ])
            changed = any(_differs(row.get(k), v) for k, v in values.items())
            changed = changed or row.get("canonical_key") != rec.canonical_key
            # Never republish archived rows; only promote draft -> published when a description appears.
            publication = row["publication_status"]
            if publication == "draft" and publishable:
                publication = "published"
                changed = True
            set_sql = ", ".join(f"{k} = %({k})s" for k in values)
            cur.execute(
                f"""
                UPDATE tools SET {set_sql},
                  canonical_key = %(canonical_key)s,
                  is_official = %(is_official)s,
                  verification_evidence = %(evidence)s::jsonb,
                  source_metadata = source_metadata || %(metadata)s::jsonb,
                  publication_status = %(publication)s::publication_status,
                  availability_status = %(availability)s,
                  last_seen_at = now(),
                  verified_at = now(),
                  marketly_indexed_at = CASE WHEN %(changed)s THEN NULL ELSE marketly_indexed_at END,
                  updated_at = CASE WHEN %(changed)s THEN now() ELSE updated_at END
                WHERE id = %(id)s::uuid
                """,
                {
                    **values,
                    "canonical_key": rec.canonical_key,
                    "is_official": values["publisher_verification"] == "official",
                    "evidence": evidence,
                    "metadata": json.dumps(metadata),
                    "publication": publication,
                    "availability": "available" if rec.available else "unavailable",
                    "changed": changed,
                    "id": tool_id,
                },
            )
            if changed:
                counts.updated += 1
            else:
                counts.unchanged += 1

        self._provenance(cur, tool_id, source_id, rec)
        self._tags(cur, tool_id, rec.tags)

    def _merge_duplicate(self, cur: psycopg.Cursor, dup: dict[str, Any], rec: CatalogRecord, source_id: str) -> None:
        """Same resource from another source: keep one row, fill gaps, record provenance."""
        cur.execute(
            """
            UPDATE tools SET
              image_url = coalesce(image_url, %(image_url)s),
              publisher_avatar_url = coalesce(publisher_avatar_url, %(publisher_avatar_url)s),
              github_stars = coalesce(github_stars, %(github_stars)s),
              install_count = coalesce(install_count, %(install_count)s),
              install_count_source = coalesce(install_count_source, %(install_count_source)s),
              website_url = coalesce(website_url, %(website_url)s),
              last_seen_at = now()
            WHERE id = %(id)s
            """,
            {**self._values(rec), "id": dup["id"]},
        )
        self._provenance(cur, str(dup["id"]), source_id, rec)

    def upsert_provenance_only(self, rec: CatalogRecord, source_id: str) -> None:
        """Record that another listing points at an already-imported resource."""
        with self.conn.cursor() as cur:
            cur.execute("SELECT id::text AS id FROM tools WHERE canonical_key = %s", (rec.canonical_key,))
            row = cur.fetchone()
            if row:
                cur.execute(
                    """
                    UPDATE tools SET source_metadata = jsonb_set(source_metadata, '{also_listed_in}',
                      coalesce(source_metadata->'also_listed_in', '[]'::jsonb) || to_jsonb(%s::text), true)
                    WHERE id = %s::uuid AND NOT coalesce(source_metadata->'also_listed_in', '[]'::jsonb) ? %s
                    """,
                    (rec.official_url, row["id"], rec.official_url),
                )
        self.conn.commit()

    @staticmethod
    def _provenance(cur: psycopg.Cursor, tool_id: str, source_id: str, rec: CatalogRecord) -> None:
        cur.execute(
            """
            INSERT INTO tool_source_provenance (tool_id, source_id, external_url, external_id, last_verified_at)
            VALUES (%s::uuid, %s::uuid, %s, %s, now())
            ON CONFLICT (tool_id, source_id) DO UPDATE
              SET external_url = EXCLUDED.external_url, external_id = EXCLUDED.external_id, last_verified_at = now()
            """,
            (tool_id, source_id, rec.official_url, rec.external_id[:300]),
        )

    @staticmethod
    def _tags(cur: psycopg.Cursor, tool_id: str, tags: list[str]) -> None:
        for raw in list(dict.fromkeys(t.strip().lower() for t in tags if t and t.strip()))[:12]:
            slug = raw.replace(" ", "-")[:60]
            cur.execute(
                "INSERT INTO tags (slug, name) VALUES (%s, %s) ON CONFLICT (slug) DO NOTHING",
                (slug, raw[:60]),
            )
            cur.execute(
                """
                INSERT INTO tool_tags (tool_id, tag_id)
                SELECT %s::uuid, id FROM tags WHERE slug = %s ON CONFLICT DO NOTHING
                """,
                (tool_id, slug),
            )

    def mark_stale(self, key_prefix: str, source_id: str) -> int:
        """After a COMPLETE run: flag rows from this source that were not seen. Never deletes."""
        with self.conn.cursor() as cur:
            cur.execute(
                """
                UPDATE tools SET availability_status = 'missing_from_source', updated_at = now()
                WHERE canonical_key LIKE %s AND source_id = %s::uuid
                  AND (last_seen_at IS NULL OR last_seen_at < %s)
                  AND availability_status <> 'missing_from_source'
                """,
                (key_prefix + "%", source_id, self._run_started_at),
            )
            n = cur.rowcount
        self.conn.commit()
        return n


def strip_nul(value: Any) -> Any:
    """PostgreSQL text/jsonb cannot store NUL bytes; strip them from untrusted source data."""
    if isinstance(value, str):
        return value.replace("\x00", "")
    if isinstance(value, dict):
        return {strip_nul(k): strip_nul(v) for k, v in value.items()}
    if isinstance(value, list):
        return [strip_nul(v) for v in value]
    return value


def _differs(old: Any, new: Any) -> bool:
    if old is None and new is None:
        return False
    if hasattr(old, "isoformat") and isinstance(new, str):
        return old.isoformat()[:19] != new.replace("Z", "+00:00")[:19]
    return old != new
