from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any

from app.db import get_db_connection
from app.rag.chunking import chunk_document, compute_content_hash
from app.rag.embeddings import EmbeddingProvider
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
                    chunks_indexed=0,
                    reused_existing_embeddings=True,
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
                    """
                    INSERT INTO document_chunks (
                        document_id, chunk_index, content, token_count, metadata, embedding
                    )
                    VALUES (%s::uuid, %s, %s, %s, %s::jsonb, %s::vector)
                    """,
                    (
                        doc_id,
                        chunk.chunk_index,
                        chunk.content,
                        chunk.token_count,
                        json.dumps(chunk_meta),
                        vec,
                    ),
                )
        conn.commit()

    return IngestionResult(
        document_id=doc_id,
        slug=slug,
        chunks_indexed=len(chunks),
        reused_existing_embeddings=False,
    )
