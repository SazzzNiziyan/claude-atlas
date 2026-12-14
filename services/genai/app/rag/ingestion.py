from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any

from app.db import get_db_connection
from app.rag.chunking import chunk_document, compute_content_hash
from app.rag.embeddings import VECTOR_COLUMN, EmbeddingProvider
from app.security.guardrails import validate_safe_external_url


@dataclass
class IngestionResult:
    document_id: str
    slug: str
    chunks_indexed: int
    reused_existing_embeddings: bool


def ingest_approved_document(
    source_type: str,
    external_id: str,
    slug: str,
    title: str,
    source_url: str,
    content: str,
    embedder: EmbeddingProvider,
    metadata: dict[str, Any] | None = None,
    is_approved: bool = True,
) -> IngestionResult:
    """
    Ingest an approved knowledge document into PostgreSQL + pgvector.
    Reuses existing embeddings when content_hash is unchanged (cost optimization).
    """
    validate_safe_external_url(source_url, allowed_domains=[], resolve_dns=False)
    content_hash = compute_content_hash(content)

    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id::text AS id, content_hash
                FROM knowledge_documents
                WHERE source_type = %s AND external_id = %s
                """,
                (source_type, external_id),
            )
            existing = cur.fetchone()

            if existing and existing["content_hash"] == content_hash:
                # Unchanged content: keep the chunks. Any chunk lacking a vector from the
                # current model (e.g. only a legacy 1536-d OpenAI vector) is re-embedded in
                # place; legacy columns are left untouched.
                refreshed = reembed_document_chunks(cur, embedder, existing["id"])
                cur.execute(
                    """
                    UPDATE knowledge_documents
                    SET is_approved = %s, title = %s, source_url = %s, last_indexed_at = now()
                    WHERE id = %s::uuid
                    """,
                    (is_approved, title, source_url, existing["id"]),
                )
                conn.commit()
                return IngestionResult(
                    document_id=existing["id"],
                    slug=slug,
                    chunks_indexed=refreshed,
                    reused_existing_embeddings=refreshed == 0,
                )

            cur.execute(
                """
                INSERT INTO knowledge_documents (
                    source_type, external_id, slug, title, source_url,
                    content_hash, is_approved, last_indexed_at
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, now())
                ON CONFLICT (source_type, external_id) DO UPDATE SET
                    slug = EXCLUDED.slug,
                    title = EXCLUDED.title,
                    source_url = EXCLUDED.source_url,
                    content_hash = EXCLUDED.content_hash,
                    is_approved = EXCLUDED.is_approved,
                    last_indexed_at = now()
                RETURNING id::text AS id
                """,
                (source_type, external_id, slug, title, source_url, content_hash, is_approved),
            )
            doc_id = cur.fetchone()["id"]

            chunks = chunk_document(content)
            vectors = embedder.embed_documents([c.content for c in chunks]) if chunks else []

            cur.execute("DELETE FROM document_chunks WHERE document_id = %s::uuid", (doc_id,))

            for chunk, vec in zip(chunks, vectors, strict=True):
                chunk_meta = {**(metadata or {}), "section": chunk.section_heading, "slug": slug}
                cur.execute(
                    f"""
                    INSERT INTO document_chunks (
                        document_id, chunk_index, content, token_count, metadata,
                        {VECTOR_COLUMN}, embedding_model
                    )
                    VALUES (%s::uuid, %s, %s, %s, %s::jsonb, %s::vector, %s)
                    """,
                    (
                        doc_id,
                        chunk.chunk_index,
                        chunk.content,
                        chunk.token_count,
                        json.dumps(chunk_meta),
                        vec,
                        embedder.model_name,
                    ),
                )
        conn.commit()

    return IngestionResult(
        document_id=doc_id,
        slug=slug,
        chunks_indexed=len(chunks),
        reused_existing_embeddings=False,
    )


def reembed_document_chunks(cur: Any, embedder: EmbeddingProvider, document_id: str | None = None,
                            limit: int = 500) -> int:
    """
    Fill the current vector column for chunks that lack a vector from `embedder`'s model,
    reusing the stored chunk text (no source re-fetch). Updates rows in place, so legacy
    vectors in other columns are preserved. Restrict to one document, or process up to
    `limit` chunks catalogue-wide. Returns the number of chunks embedded.
    """
    doc_filter = "AND document_id = %(doc)s::uuid" if document_id else ""
    cur.execute(
        f"""
        SELECT id::text AS id, content
        FROM document_chunks
        WHERE ({VECTOR_COLUMN} IS NULL OR embedding_model IS DISTINCT FROM %(model)s)
          {doc_filter}
        ORDER BY document_id, chunk_index
        LIMIT %(limit)s
        """,
        {"model": embedder.model_name, "doc": document_id, "limit": limit},
    )
    rows = cur.fetchall()
    if not rows:
        return 0
    vectors = embedder.embed_documents([r["content"] for r in rows])
    for row, vec in zip(rows, vectors, strict=True):
        cur.execute(
            f"UPDATE document_chunks SET {VECTOR_COLUMN} = %s::vector, embedding_model = %s WHERE id = %s::uuid",
            (vec, embedder.model_name, row["id"]),
        )
    return len(rows)


def format_resource_rag_document(resource: dict[str, Any]) -> str:
    """Render an approved ecosystem resource into grounded Markdown chunks without invented fields."""
    lines = [
        f"# {resource['name']}",
        f"Type: {resource.get('tool_type', 'tool')}",
        f"Source: {resource.get('source_name', 'External Source')}",
        f"Official URL: {resource['official_url']}",
    ]
    if resource.get("origin_kind"):
        lines.append(f"Origin: {resource['origin_kind']}")
    if resource.get("license_spdx"):
        lines.append(f"License: {resource['license_spdx']}")
    if resource.get("repo_url"):
        lines.append(f"Repository: {resource['repo_url']}")
    if resource.get("install_command"):
        lines.append(f"Install Command: `{resource['install_command']}`")
    if resource.get("tagline"):
        lines.extend(["", "## Summary", str(resource["tagline"])])
    if resource.get("description"):
        lines.extend(["", "## Overview", str(resource["description"])])
    return "\n".join(lines).strip()


def ingest_verified_catalog_to_rag(
    resources: list[dict[str, Any]],
    embedder: EmbeddingProvider,
    *,
    limit: int | None = None,
) -> dict[str, Any]:
    """Ingest verified published catalog resources into knowledge_documents & document_chunks."""
    selected = resources[:limit] if limit and limit > 0 else resources
    ingested = 0
    reused = 0
    skipped = 0
    chunks_indexed = 0

    for item in selected:
        official_url = str(item.get("official_url") or "")
        slug = str(item.get("slug") or "")
        name = str(item.get("name") or "")
        if not official_url or not slug or not name:
            skipped += 1
            continue
        doc_text = format_resource_rag_document(item)
        res = ingest_approved_document(
            source_type="tool_entry",
            external_id=slug,
            slug=slug,
            title=name,
            source_url=official_url,
            content=doc_text,
            embedder=embedder,
            metadata={
                "tool_type": item.get("tool_type"),
                "source_name": item.get("source_name"),
                "license_spdx": item.get("license_spdx"),
                "origin_kind": item.get("origin_kind"),
            },
            is_approved=True,
        )
        if res.reused_existing_embeddings:
            reused += 1
        else:
            ingested += 1
            chunks_indexed += res.chunks_indexed

    return {
        "processed": len(selected),
        "ingested": ingested,
        "reused": reused,
        "skipped": skipped,
        "chunks_indexed": chunks_indexed,
    }
