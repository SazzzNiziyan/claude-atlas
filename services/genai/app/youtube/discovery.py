from __future__ import annotations

import json
import re
from dataclasses import dataclass
from typing import Any

from app.db import get_db_connection
from app.rag.embeddings import EmbeddingProvider
from app.rag.ingestion import IngestionResult, ingest_approved_document
from app.youtube.providers import (
    YouTubeCandidate,
    YouTubeProvider,
    YouTubeSearchCache,
    extract_youtube_video_id,
    get_youtube_provider,
)


def classify_video_candidate(candidate: YouTubeCandidate) -> dict[str, str]:
    """Classify domain category and difficulty heuristically from verified metadata."""
    text = f"{candidate.title} {candidate.description}".lower()
    if any(k in text for k in ("n8n", "webhook", "automation", "workflow")):
        cat_slug = "automation-workflows"
    elif any(k in text for k in ("film", "motion", "remotion", "video generation", "design", "audio")):
        cat_slug = "creative-applications"
    elif any(k in text for k in ("langgraph", "rag", "eval", "mcp", "context", "embedding", "vector")):
        cat_slug = "ai-development"
    elif any(k in text for k in ("devops", "backend", "frontend", "system design", "security", "harness")):
        cat_slug = "software-engineering"
    else:
        cat_slug = "claude-ecosystem"

    if any(k in text for k in ("advanced", "subagent", "judge", "harness", "architecture", "production")):
        difficulty = "advanced"
    elif any(k in text for k in ("workshop", "course", "mcp", "debug", "memory")):
        difficulty = "intermediate"
    else:
        difficulty = "beginner"

    return {"category_slug": cat_slug, "difficulty": difficulty}


def _slugify(title: str, video_id: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:52]
    return f"{base}-{video_id[:6].lower()}" if base else video_id.lower()


@dataclass
class VideoDiscoveryResult:
    provider: str
    query: str
    cache_hit: bool
    discovered_count: int
    duplicate_count: int
    pending_candidates: list[dict[str, Any]]


def discover_youtube_videos(
    query: str = "",
    *,
    youtube_url: str | None = None,
    triggered_by_id: str | None = None,
    provider: YouTubeProvider | None = None,
    cache: YouTubeSearchCache | None = None,
    persist_to_db: bool = True,
) -> VideoDiscoveryResult:
    """
    Execute YouTube video discovery:
    1. Validate URL or search via permitted provider (cached)
    2. Classify domain & difficulty
    3. Detect duplicates by youtube_video_id
    4. Persist pending review records (NEVER auto-publishes!)
    """
    prov = provider or get_youtube_provider()
    cache_store = cache or YouTubeSearchCache()
    cache_hit = False

    if youtube_url:
        vid = extract_youtube_video_id(youtube_url)
        candidates = [prov.inspect_video(vid)]
        effective_query = youtube_url
    else:
        effective_query = query.strip()
        cached = cache_store.get(prov.provider_name, effective_query)
        if cached is not None:
            candidates = cached
            cache_hit = True
        else:
            candidates = prov.search_videos(effective_query, max_results=8)
            cache_store.set(prov.provider_name, effective_query, candidates)

    discovered = 0
    duplicates = 0
    pending_items: list[dict[str, Any]] = []

    if not persist_to_db:
        for cand in candidates:
            cls = classify_video_candidate(cand)
            pending_items.append({**cand.__dict__, **cls, "review_status": "pending", "publication_status": "draft"})
        return VideoDiscoveryResult(
            provider=prov.provider_name,
            query=effective_query,
            cache_hit=cache_hit,
            discovered_count=len(pending_items),
            duplicate_count=0,
            pending_candidates=pending_items,
        )

    with get_db_connection() as conn, conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO video_discovery_runs (triggered_by_id, provider, query, status)
            VALUES (%s, %s, %s, 'running')
            RETURNING id::text AS id
            """,
            (triggered_by_id, prov.provider_name, effective_query),
        )
        run_id = cur.fetchone()["id"]

        for cand in candidates:
            cur.execute(
                "SELECT id::text AS id FROM videos WHERE youtube_video_id = %s LIMIT 1",
                (cand.youtube_video_id,),
            )
            if cur.fetchone():
                duplicates += 1
                continue

            cur.execute(
                """
                INSERT INTO video_channels (
                    youtube_channel_id, name, channel_url, official_classification, last_verified_at
                )
                VALUES (%s, %s, %s, %s::channel_classification, now())
                ON CONFLICT (youtube_channel_id) DO UPDATE SET
                    name = EXCLUDED.name,
                    last_verified_at = now()
                RETURNING id::text AS id
                """,
                (
                    cand.channel_id,
                    cand.channel_name,
                    cand.channel_url,
                    cand.official_classification,
                ),
            )
            ch_id = cur.fetchone()["id"]

            cls = classify_video_candidate(cand)
            cur.execute(
                "SELECT id::text AS id FROM video_categories WHERE slug = %s LIMIT 1",
                (cls["category_slug"],),
            )
            cat_row = cur.fetchone()
            cat_id = cat_row["id"] if cat_row else None

            slug = _slugify(cand.title, cand.youtube_video_id)
            cur.execute(
                """
                INSERT INTO videos (
                    youtube_video_id, slug, canonical_url, title, description, why_useful,
                    thumbnail_url, channel_id, category_id, duration_seconds, duration_label,
                    published_at, difficulty, is_official, availability_status, embedding_allowed,
                    provenance_source, review_status, publication_status, last_checked_at
                )
                VALUES (
                    %s, %s, %s, %s, %s, %s,
                    %s, %s::uuid, %s, %s, %s,
                    %s, %s::difficulty_level, %s, %s::video_availability, %s,
                    %s, 'pending', 'draft', now()
                )
                RETURNING id::text AS id
                """,
                (
                    cand.youtube_video_id,
                    slug,
                    cand.canonical_url,
                    cand.title,
                    cand.description,
                    f"Discovered via {prov.provider_name}; awaiting human verification before publication.",
                    cand.thumbnail_url,
                    ch_id,
                    cat_id,
                    cand.duration_seconds,
                    cand.duration_label,
                    cand.published_at,
                    cls["difficulty"],
                    cand.official_classification == "official",
                    cand.availability_status,
                    cand.embedding_allowed,
                    cand.provenance_source,
                ),
            )
            video_id = cur.fetchone()["id"]

            cur.execute(
                """
                INSERT INTO review_queues (
                    queue_type, candidate_title, candidate_payload, evidence, status
                )
                VALUES ('video_candidate', %s, %s::jsonb, %s::jsonb, 'pending')
                """,
                (
                    cand.title,
                    json.dumps({"videoId": video_id, "youtubeVideoId": cand.youtube_video_id, "slug": slug, **cls}),
                    json.dumps({"canonicalUrl": cand.canonical_url, "provider": prov.provider_name, "availability": cand.availability_status}),
                ),
            )

            cur.execute(
                """
                INSERT INTO video_verification_history (
                    video_id, availability_status, embedding_allowed, notes, checked_by_id
                )
                VALUES (%s::uuid, %s::video_availability, %s, %s, %s)
                """,
                (
                    video_id,
                    cand.availability_status,
                    cand.embedding_allowed,
                    f"Initial discovery check via {prov.provider_name}",
                    triggered_by_id,
                ),
            )
            discovered += 1
            pending_items.append({"video_id": video_id, "youtube_video_id": cand.youtube_video_id, "title": cand.title, **cls})

        cur.execute(
            """
            UPDATE video_discovery_runs
            SET status = 'awaiting_approval', discovered_count = %s, duplicate_count = %s, completed_at = now()
            WHERE id = %s::uuid
            """,
            (discovered, duplicates, run_id),
        )
        conn.commit()

    return VideoDiscoveryResult(
        provider=prov.provider_name,
        query=effective_query,
        cache_hit=cache_hit,
        discovered_count=discovered,
        duplicate_count=duplicates,
        pending_candidates=pending_items,
    )


def recheck_video_availability(
    youtube_video_id: str,
    *,
    checked_by_id: str | None = None,
    provider: YouTubeProvider | None = None,
) -> dict[str, Any]:
    """Re-verify live availability & embedding permission for a video and log history."""
    prov = provider or get_youtube_provider()
    cand = prov.inspect_video(youtube_video_id)
    with get_db_connection() as conn, conn.cursor() as cur:
        cur.execute(
            """
            UPDATE videos
            SET availability_status = %s::video_availability,
                embedding_allowed = %s,
                last_checked_at = now(),
                updated_at = now()
            WHERE youtube_video_id = %s
            RETURNING id::text AS id
            """,
            (cand.availability_status, cand.embedding_allowed, youtube_video_id),
        )
        row = cur.fetchone()
        if row:
            cur.execute(
                """
                INSERT INTO video_verification_history (
                    video_id, availability_status, embedding_allowed, http_status, notes, checked_by_id
                )
                VALUES (%s::uuid, %s::video_availability, %s, %s, %s, %s)
                """,
                (
                    row["id"],
                    cand.availability_status,
                    cand.embedding_allowed,
                    cand.extra.get("http_status", 200),
                    f"Availability recheck via {prov.provider_name}",
                    checked_by_id,
                ),
            )
        conn.commit()
    return {
        "youtube_video_id": youtube_video_id,
        "availability_status": cand.availability_status,
        "embedding_allowed": cand.embedding_allowed,
    }


def ingest_video_to_rag(
    *,
    youtube_video_id: str,
    slug: str,
    title: str,
    canonical_url: str,
    description: str,
    why_useful: str,
    channel_name: str,
    embedder: EmbeddingProvider,
    transcript_text: str | None = None,
) -> IngestionResult:
    """
    Index an approved YouTube video into PostgreSQL RAG chunks.
    Strictly distinguishes metadata-only indexing from transcript-backed indexing
    so the assistant never pretends to have watched a video without transcript text.
    """
    has_transcript = bool(transcript_text and transcript_text.strip())
    grounding_type = "transcript" if has_transcript else "metadata_only"
    body_parts = [
        f"YouTube Video: {title}",
        f"Creator/Channel: {channel_name}",
        f"Source URL: {canonical_url}",
        f"Grounding Type: {grounding_type}",
        f"Description: {description}",
        f"Why Useful: {why_useful}",
    ]
    if has_transcript and transcript_text:
        body_parts.append(f"Verified Transcript Excerpt:\n{transcript_text.strip()}")

    return ingest_approved_document(
        source_type="youtube_video",
        external_id=youtube_video_id,
        slug=slug,
        title=title,
        source_url=canonical_url,
        content="\n\n".join(body_parts),
        embedder=embedder,
        metadata={"grounding_type": grounding_type, "channel_name": channel_name},
        is_approved=True,
    )


def recommend_indexed_videos(query: str, limit: int = 3) -> list[dict[str, Any]]:
    """Retrieve grounded, published, available YouTube videos matching a learning query."""
    capped = max(1, min(limit, 8))
    try:
        with get_db_connection() as conn, conn.cursor() as cur:
            cur.execute(
                """
                SELECT v.slug, v.youtube_video_id, v.title, v.canonical_url,
                       v.difficulty::text AS difficulty, v.why_useful,
                       v.transcript_available, vc.name AS channel_name,
                       ts_rank_cd(v.search_vector, websearch_to_tsquery('english', %s)) AS rank
                FROM videos v
                JOIN video_channels vc ON vc.id = v.channel_id
                WHERE v.publication_status = 'published'
                  AND v.review_status = 'approved'
                  AND v.availability_status = 'available'
                  AND (
                    v.search_vector @@ websearch_to_tsquery('english', %s)
                    OR v.title ILIKE %s
                    OR v.description ILIKE %s
                  )
                ORDER BY rank DESC, v.popularity_score DESC
                LIMIT %s
                """,
                (query, query, f"%{query}%", f"%{query}%", capped),
            )
            rows = list(cur.fetchall())
            for r in rows:
                r["grounding_basis"] = "transcript" if r.get("transcript_available") else "metadata_only"
            return rows
    except Exception:
        return []
