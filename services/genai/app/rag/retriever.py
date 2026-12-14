from __future__ import annotations

import logging
import math
import re
from dataclasses import dataclass, field
from typing import Any

import psycopg

from app.db import get_db_connection
from app.rag.embeddings import VECTOR_COLUMN, EmbeddingProvider

logger = logging.getLogger("claude_atlas.genai.retriever")


@dataclass
class RetrievedChunk:
    chunk_id: str
    document_id: str
    title: str
    slug: str
    source_type: str
    source_url: str
    content: str
    token_count: int
    dense_score: float = 0.0
    lexical_score: float = 0.0
    rrf_score: float = 0.0
    rerank_score: float = 0.0
    metadata: dict[str, Any] = field(default_factory=dict)


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b, strict=True))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return dot / (na * nb)


def reciprocal_rank_fusion(
    dense_ranked: list[RetrievedChunk],
    lexical_ranked: list[RetrievedChunk],
    k: int = 60,
    top_n: int = 12,
) -> list[RetrievedChunk]:
    """
    Fuse dense vector results and sparse FTS results via Reciprocal Rank Fusion:
    RRF(d) = sum(1 / (k + rank_i(d)))
    """
    by_id: dict[str, RetrievedChunk] = {}

    for rank, item in enumerate(dense_ranked, start=1):
        entry = by_id.setdefault(item.chunk_id, item)
        entry.dense_score = max(entry.dense_score, item.dense_score)
        entry.rrf_score += 1.0 / (k + rank)

    for rank, item in enumerate(lexical_ranked, start=1):
        entry = by_id.setdefault(item.chunk_id, item)
        entry.lexical_score = max(entry.lexical_score, item.lexical_score)
        entry.rrf_score += 1.0 / (k + rank)

    fused = sorted(by_id.values(), key=lambda c: c.rrf_score, reverse=True)
    return fused[:top_n]


def rerank_chunks(
    query: str,
    chunks: list[RetrievedChunk],
    top_k: int = 5,
) -> list[RetrievedChunk]:
    """
    Deterministic multi-signal reranker combining RRF score, exact term coverage,
    phrase match bonus, and per-document diversity penalty.
    """
    query_terms = [t for t in re.findall(r"[a-z0-9_\-]{2,}", query.lower())]
    query_term_set = set(query_terms)
    normalized_query = " ".join(query.lower().split())

    scored: list[RetrievedChunk] = []
    for chunk in chunks:
        lower_content = chunk.content.lower()
        lower_title = chunk.title.lower()
        content_terms = set(re.findall(r"[a-z0-9_\-]{2,}", lower_content))
        title_terms = set(re.findall(r"[a-z0-9_\-]{2,}", lower_title))

        term_coverage = (
            len(query_term_set & content_terms) / len(query_term_set)
            if query_term_set
            else 0.0
        )
        title_coverage = (
            len(query_term_set & title_terms) / len(query_term_set)
            if query_term_set
            else 0.0
        )
        phrase_bonus = 0.25 if normalized_query and normalized_query in lower_content else 0.0

        chunk.rerank_score = round(
            (chunk.rrf_score * 15.0)
            + (term_coverage * 0.45)
            + (title_coverage * 0.30)
            + phrase_bonus,
            6,
        )
        scored.append(chunk)

    # Diversity-aware greedy selection (cap 2 chunks per document before spilling)
    ordered = sorted(scored, key=lambda c: c.rerank_score, reverse=True)
    selected: list[RetrievedChunk] = []
    doc_counts: dict[str, int] = {}
    deferred: list[RetrievedChunk] = []

    for chunk in ordered:
        count = doc_counts.get(chunk.document_id, 0)
        if count < 2:
            selected.append(chunk)
            doc_counts[chunk.document_id] = count + 1
            if len(selected) >= top_k:
                break
        else:
            deferred.append(chunk)

    while len(selected) < top_k and deferred:
        selected.append(deferred.pop(0))

    return selected


def hybrid_retrieve_pg(
    query: str,
    embedder: EmbeddingProvider,
    top_k: int = 6,
    source_type_filter: str | None = None,
) -> list[RetrievedChunk]:
    """
    Execute hybrid retrieval against PostgreSQL (pgvector HNSW + GIN tsvector)
    restricted strictly to approved knowledge_documents.
    """
    query_vec = embedder.embed_query(query)
    candidate_limit = max(12, top_k * 3)

    filter_sql = "AND kd.source_type = %(source_type)s" if source_type_filter else ""
    params: dict[str, Any] = {
        "qvec": query_vec,
        "qtext": query,
        "limit": candidate_limit,
        "embedding_model": embedder.model_name,
    }
    if source_type_filter:
        params["source_type"] = source_type_filter

    dense_sql = f"""
        SELECT
            dc.id::text AS chunk_id,
            kd.id::text AS document_id,
            kd.title,
            kd.slug,
            kd.source_type,
            kd.source_url,
            dc.content,
            dc.token_count,
            dc.metadata,
            1 - (dc.{VECTOR_COLUMN} <=> %(qvec)s::vector) AS dense_score
        FROM document_chunks dc
        JOIN knowledge_documents kd ON kd.id = dc.document_id
        WHERE kd.is_approved = TRUE
          AND dc.{VECTOR_COLUMN} IS NOT NULL
          -- Only compare against vectors from the same model as the query vector.
          AND dc.embedding_model = %(embedding_model)s
          {filter_sql}
        ORDER BY dc.{VECTOR_COLUMN} <=> %(qvec)s::vector ASC
        LIMIT %(limit)s
    """

    lexical_sql = f"""
        SELECT
            dc.id::text AS chunk_id,
            kd.id::text AS document_id,
            kd.title,
            kd.slug,
            kd.source_type,
            kd.source_url,
            dc.content,
            dc.token_count,
            dc.metadata,
            ts_rank_cd(dc.search_vector, websearch_to_tsquery('english', %(qtext)s)) AS lexical_score
        FROM document_chunks dc
        JOIN knowledge_documents kd ON kd.id = dc.document_id
        WHERE kd.is_approved = TRUE
          AND dc.search_vector @@ websearch_to_tsquery('english', %(qtext)s)
          {filter_sql}
        ORDER BY lexical_score DESC
        LIMIT %(limit)s
    """

    with get_db_connection() as conn, conn.cursor() as cur:
        dense_rows: list[dict[str, Any]] = []
        try:
            # Savepoint: if the vector column is missing (migration 0012 not yet applied),
            # roll back just this query and continue with full-text retrieval.
            with conn.transaction():
                cur.execute(dense_sql, params)
                dense_rows = cur.fetchall()
        except psycopg.errors.UndefinedColumn:
            logger.warning(
                "Dense retrieval skipped: document_chunks.%s is missing (apply migration "
                "0012_gemini_embeddings.sql). Serving full-text results only.",
                VECTOR_COLUMN,
            )
        cur.execute(lexical_sql, params)
        lexical_rows = cur.fetchall()

    dense_chunks = [
        RetrievedChunk(
            chunk_id=r["chunk_id"],
            document_id=r["document_id"],
            title=r["title"],
            slug=r["slug"],
            source_type=r["source_type"],
            source_url=r["source_url"],
            content=r["content"],
            token_count=r["token_count"],
            dense_score=float(r["dense_score"] or 0.0),
            metadata=r["metadata"] or {},
        )
        for r in dense_rows
    ]

    lexical_chunks = [
        RetrievedChunk(
            chunk_id=r["chunk_id"],
            document_id=r["document_id"],
            title=r["title"],
            slug=r["slug"],
            source_type=r["source_type"],
            source_url=r["source_url"],
            content=r["content"],
            token_count=r["token_count"],
            lexical_score=float(r["lexical_score"] or 0.0),
            metadata=r["metadata"] or {},
        )
        for r in lexical_rows
    ]

    fused = reciprocal_rank_fusion(dense_chunks, lexical_chunks, top_n=candidate_limit)
    return rerank_chunks(query, fused, top_k=top_k)
