from __future__ import annotations

import json
from dataclasses import dataclass, replace
from typing import Any
from urllib.parse import urlparse

import httpx

from app.db import get_db_connection
from app.security.guardrails import ssrf_guarded_client, validate_safe_external_url
from app.sources.connectors import (
    ExternalResourceCandidate,
    SourceFetchOutcome,
    run_connector_for_source,
)
from app.sources.website_extractor import (
    is_untrusted_non_website_url,
    normalize_http_url,
)


@dataclass
class SourceSyncSummary:
    source_id: str | None
    source_name: str
    base_url: str
    access_status: str
    discovered_count: int
    imported_count: int
    duplicate_count: int
    total_available_estimate: int | None
    inaccessible_sections: list[str]
    validated_count: int = 0
    rejected_count: int = 0
    api_quota_note: str | None = None
    error: str | None = None


def validate_candidates(
    candidates: list[ExternalResourceCandidate],
) -> tuple[list[ExternalResourceCandidate], int]:
    """Validate required fields and HTTPS scheme before deduplication or persistence."""
    valid: list[ExternalResourceCandidate] = []
    rejected = 0
    for cand in candidates:
        if (
            not cand.name.strip()
            or not cand.tagline.strip()
            or not cand.description.strip()
            or not cand.official_url.startswith("https://")
        ):
            rejected += 1
            continue
        valid.append(cand)
    return valid, rejected


def _merge_candidate_records(
    existing: ExternalResourceCandidate,
    cand: ExternalResourceCandidate,
) -> ExternalResourceCandidate:
    """
    Merge metadata between two duplicate candidates idempotently without losing
    verified fields, overwriting useful metadata with nulls, or mislabeling community items.
    """
    if cand.is_official and not existing.is_official:
        primary, secondary = cand, existing
    else:
        primary, secondary = existing, cand

    # Accept secondary website_url only if primary lacks one and URL passes non-website filter
    merged_website = primary.website_url
    merged_evidence = primary.website_evidence
    if not merged_website and secondary.website_url:
        clean_site = normalize_http_url(secondary.website_url)
        if clean_site and not is_untrusted_non_website_url(
            clean_site,
            repo_url=primary.repo_url or secondary.repo_url,
            docs_url=primary.docs_url or secondary.docs_url,
            allow_docs_as_homepage=False,
        ):
            merged_website = clean_site
            merged_evidence = secondary.website_evidence or f"Merged from {secondary.source_name}"

    merged_repo = primary.repo_url or secondary.repo_url
    merged_docs = primary.docs_url or secondary.docs_url
    merged_tags = list(dict.fromkeys([*primary.tags, *secondary.tags]))

    return replace(
        primary,
        website_url=merged_website,
        website_evidence=merged_evidence,
        repo_url=merged_repo,
        docs_url=merged_docs,
        license_spdx=primary.license_spdx or secondary.license_spdx,
        install_command=primary.install_command or secondary.install_command,
        permissions_notes=primary.permissions_notes or secondary.permissions_notes,
        popularity_score=max(primary.popularity_score, secondary.popularity_score),
        tags=merged_tags,
    )


def _canonical_repo_dedup_key(cand: ExternalResourceCandidate) -> str | None:
    if not cand.repo_url:
        return None
    normalized = cand.repo_url.rstrip("/").lower()
    if normalized == cand.source_base_url.rstrip("/").lower():
        return None
    parsed = urlparse(normalized)
    parts = [p for p in parsed.path.split("/") if p]
    if len(parts) != 2:
        return None
    return f"repo:{parsed.netloc}/{parts[0]}/{parts[1]}"


def deduplicate_candidates(
    candidates: list[ExternalResourceCandidate],
) -> tuple[list[ExternalResourceCandidate], int]:
    """
    Deduplicate resources across websites by canonical (tool_type, name),
    specific repository URL, or normalized official_url. Preserves official
    classification and merges missing trustworthy metadata (website_url, repo_url, docs_url).
    """
    records_by_key: dict[str, ExternalResourceCandidate] = {}
    url_to_key: dict[str, str] = {}
    repo_to_key: dict[str, str] = {}
    duplicates = 0

    for cand in candidates:
        url_key = cand.official_url.rstrip("/").lower()
        name_key = cand.name.strip().lower()
        dedup_key = f"{cand.tool_type}:{name_key}"
        repo_key = _canonical_repo_dedup_key(cand)

        existing_key = (
            (dedup_key if dedup_key in records_by_key else None)
            or (repo_to_key.get(repo_key) if repo_key else None)
            or url_to_key.get(url_key)
        )
        if existing_key is not None:
            duplicates += 1
            merged = _merge_candidate_records(records_by_key[existing_key], cand)
            records_by_key[existing_key] = merged
            url_to_key[merged.official_url.rstrip("/").lower()] = existing_key
            if repo_key:
                repo_to_key[repo_key] = existing_key
            continue

        records_by_key[dedup_key] = cand
        url_to_key[url_key] = dedup_key
        if repo_key:
            repo_to_key[repo_key] = dedup_key

    return list(records_by_key.values()), duplicates


def sync_external_source(
    base_url: str,
    *,
    source_id: str | None = None,
    triggered_by_id: str | None = None,
    client: httpx.Client | None = None,
    persist_to_db: bool = True,
) -> SourceSyncSummary:
    """
    Run permitted discovery against an external ecosystem source, normalize metadata,
    detect duplicates, persist pending review queue items (never auto-publishes),
    and record exact source coverage & inaccessible sections.
    """
    validate_safe_external_url(base_url, allowed_domains=[], resolve_dns=client is None)
    outcome: SourceFetchOutcome = run_connector_for_source(base_url, client=client)
    valid_items, rejected_count = validate_candidates(outcome.items)
    unique_items, in_batch_dups = deduplicate_candidates(valid_items)

    if not persist_to_db:
        return SourceSyncSummary(
            source_id=source_id,
            source_name=outcome.source_name,
            base_url=outcome.base_url,
            access_status=outcome.access_status,
            discovered_count=len(outcome.items),
            imported_count=len(unique_items),
            duplicate_count=in_batch_dups,
            total_available_estimate=outcome.total_available_estimate,
            inaccessible_sections=outcome.inaccessible_sections,
            validated_count=len(valid_items),
            rejected_count=rejected_count,
            api_quota_note=outcome.api_quota_note,
            error=outcome.error,
        )

    imported = 0
    duplicates = in_batch_dups

    with get_db_connection() as conn, conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO sources (
                name, base_url, source_type, is_approved, is_enabled, provider_kind,
                access_status, total_available_estimate, inaccessible_sections
            )
            VALUES (%s, %s, %s::source_type, true, true, %s, %s, %s, %s::jsonb)
            ON CONFLICT (base_url) DO UPDATE SET
                provider_kind = EXCLUDED.provider_kind,
                access_status = EXCLUDED.access_status,
                total_available_estimate = EXCLUDED.total_available_estimate,
                inaccessible_sections = EXCLUDED.inaccessible_sections
            RETURNING id::text AS id
            """,
            (
                outcome.source_name,
                outcome.base_url,
                outcome.source_type,
                outcome.provider_kind,
                outcome.access_status,
                outcome.total_available_estimate,
                json.dumps(outcome.inaccessible_sections),
            ),
        )
        resolved_source_id = cur.fetchone()["id"]

        for cand in unique_items:
            cur.execute(
                """
                SELECT id::text AS id FROM tools
                WHERE slug = %s OR official_url = %s OR (repo_url IS NOT NULL AND repo_url = %s)
                LIMIT 1
                """,
                (cand.slug, cand.official_url, cand.repo_url),
            )
            existing = cur.fetchone()
            if existing:
                duplicates += 1
                cur.execute(
                    """
                    UPDATE tools
                    SET website_url = COALESCE(tools.website_url, %s),
                        repo_url = COALESCE(tools.repo_url, %s),
                        docs_url = COALESCE(tools.docs_url, %s),
                        license_spdx = COALESCE(tools.license_spdx, %s),
                        updated_at = now()
                    WHERE id = %s::uuid
                    """,
                    (
                        cand.website_url,
                        cand.repo_url,
                        cand.docs_url,
                        cand.license_spdx,
                        existing["id"],
                    ),
                )
                cur.execute(
                    """
                    INSERT INTO tool_source_provenance (tool_id, source_id, external_url, external_id, last_verified_at)
                    VALUES (%s::uuid, %s::uuid, %s, %s, now())
                    ON CONFLICT (tool_id, source_id) DO UPDATE SET last_verified_at = now()
                    """,
                    (existing["id"], resolved_source_id, cand.official_url, cand.external_id),
                )
                continue

            cur.execute(
                "SELECT id::text AS id FROM categories WHERE slug = %s LIMIT 1",
                (cand.category_slug,),
            )
            cat_row = cur.fetchone()
            if not cat_row:
                cur.execute("SELECT id::text AS id FROM categories LIMIT 1")
                cat_row = cur.fetchone()

            cur.execute(
                """
                INSERT INTO tools (
                    slug, external_id, name, tool_type, tagline, description, category_id, source_id,
                    website_url, official_url, repo_url, docs_url, pricing_model, verification_status, publication_status,
                    is_official, origin_kind, license_spdx, difficulty, prerequisites, permissions_notes,
                    examples, popularity_score, install_command, evidence_summary
                )
                VALUES (
                    %s, %s, %s, %s::tool_type, %s, %s, %s::uuid, %s::uuid,
                    %s, %s, %s, %s, %s::pricing_model, 'pending', 'draft',
                    %s, %s::resource_origin_kind, %s, %s::difficulty_level, %s::jsonb, %s,
                    %s::jsonb, %s, %s, %s
                )
                RETURNING id::text AS id
                """,
                (
                    cand.slug,
                    cand.external_id,
                    cand.name,
                    cand.tool_type,
                    cand.tagline,
                    cand.description,
                    cat_row["id"],
                    resolved_source_id,
                    cand.website_url,
                    cand.official_url,
                    cand.repo_url,
                    cand.docs_url,
                    cand.pricing_model,
                    cand.is_official,
                    cand.origin_kind,
                    cand.license_spdx,
                    cand.difficulty,
                    json.dumps(cand.prerequisites),
                    cand.permissions_notes,
                    json.dumps(cand.examples),
                    cand.popularity_score,
                    cand.install_command,
                    f"Discovered from {cand.source_name}; awaiting human approval.",
                ),
            )
            new_tool_id = cur.fetchone()["id"]
            cur.execute(
                """
                INSERT INTO tool_source_provenance (tool_id, source_id, external_url, external_id)
                VALUES (%s::uuid, %s::uuid, %s, %s)
                ON CONFLICT DO NOTHING
                """,
                (new_tool_id, resolved_source_id, cand.official_url, cand.external_id),
            )
            cur.execute(
                """
                INSERT INTO review_queues (
                    queue_type, candidate_title, candidate_payload, evidence, status
                )
                VALUES ('external_resource', %s, %s::jsonb, %s::jsonb, 'pending')
                """,
                (
                    cand.name,
                    json.dumps({"toolId": new_tool_id, "slug": cand.slug, "toolType": cand.tool_type}),
                    json.dumps({"sourceName": cand.source_name, "officialUrl": cand.official_url}),
                ),
            )
            imported += 1

        cur.execute(
            """
            UPDATE sources
            SET discovered_count = %s,
                imported_count = imported_count + %s,
                validated_count = %s,
                rejected_count = %s,
                api_quota_note = %s,
                last_discovery_status = %s,
                last_fetched_at = now(),
                last_successful_sync_at = now()
            WHERE id = %s::uuid
            """,
            (
                len(outcome.items),
                imported,
                len(valid_items),
                rejected_count,
                outcome.api_quota_note,
                outcome.access_status,
                resolved_source_id,
            ),
        )
        cur.execute(
            """
            INSERT INTO source_discovery_logs (
                source_id, triggered_by_id, status, discovered_count, imported_count,
                duplicate_count, validated_count, rejected_count, inaccessible_sections, completed_at
            )
            VALUES (%s::uuid, %s, %s, %s, %s, %s, %s, %s, %s::jsonb, now())
            """,
            (
                resolved_source_id,
                triggered_by_id,
                outcome.access_status,
                len(outcome.items),
                imported,
                duplicates,
                len(valid_items),
                rejected_count,
                json.dumps(outcome.inaccessible_sections),
            ),
        )
        conn.commit()

    return SourceSyncSummary(
        source_id=resolved_source_id,
        source_name=outcome.source_name,
        base_url=outcome.base_url,
        access_status=outcome.access_status,
        discovered_count=len(outcome.items),
        imported_count=imported,
        duplicate_count=duplicates,
        total_available_estimate=outcome.total_available_estimate,
        inaccessible_sections=outcome.inaccessible_sections,
        validated_count=len(valid_items),
        rejected_count=rejected_count,
        api_quota_note=outcome.api_quota_note,
    )


def verify_published_tool_links(limit: int = 25, client: httpx.Client | None = None) -> dict[str, Any]:
    """Re-verify official_url availability for published tools and mark stale/unavailable entries."""
    checked = 0
    unavailable = 0
    own_client = client is None
    # official_url values come from community submissions, so every request and
    # redirect hop must pass the SSRF guardrail.
    c = client or ssrf_guarded_client(timeout=8.0)
    try:
        with get_db_connection() as conn, conn.cursor() as cur:
            cur.execute(
                """
                SELECT id::text AS id, official_url
                FROM tools
                WHERE publication_status = 'published'
                ORDER BY verified_at ASC NULLS FIRST
                LIMIT %s
                """,
                (limit,),
            )
            rows = cur.fetchall()
            for r in rows:
                checked += 1
                status = "available"
                try:
                    resp = c.head(r["official_url"])
                    if resp.status_code >= 400:
                        resp = c.get(r["official_url"])
                    if resp.status_code >= 400:
                        status = "unavailable"
                        unavailable += 1
                except Exception:
                    status = "unavailable"
                    unavailable += 1
                cur.execute(
                    "UPDATE tools SET availability_status = %s, verified_at = now() WHERE id = %s::uuid",
                    (status, r["id"]),
                )
            conn.commit()
    finally:
        if own_client:
            c.close()
    return {"checked": checked, "unavailable": unavailable}
