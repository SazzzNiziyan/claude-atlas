from __future__ import annotations

import logging
import math
import re
from dataclasses import dataclass, field, replace
from typing import Any

import psycopg

from app.db import get_db_connection
from app.rag.embeddings import VECTOR_COLUMN, EmbeddingProvider

logger = logging.getLogger("claude_atlas.genai.retriever")


@dataclass
class RetrievalDiagnostics:
    initial_source_filter: str | None
    broadened_source_filter: bool = False
    used_or_lexical_fallback: bool = False
    dense_candidate_count: int = 0
    lexical_candidate_count: int = 0
    final_candidate_count: int = 0
    embedding_model: str = ""
    compatible_embeddings_found: bool = False
    fallback_strategy: str = "strict_hybrid"


_LEXICAL_STOPWORDS = frozenset({
    "i", "me", "my", "we", "you", "your", "a", "an", "the", "and", "or", "but",
    "in", "on", "at", "to", "for", "of", "with", "by", "from", "as", "is", "are",
    "was", "were", "be", "been", "being", "have", "has", "had", "do", "does", "did",
    "can", "could", "should", "would", "will", "want", "need", "how", "what", "which",
    "who", "when", "where", "why", "this", "that", "these", "those", "it", "its",
    "show", "tell", "give", "using", "use", "about", "into",
})


def build_or_tsquery(query: str, max_terms: int = 8) -> str:
    """Build a safe, parameterized OR tsquery expression from meaningful query tokens."""
    tokens = re.findall(r"[a-z0-9]+", (query or "").lower())
    seen: set[str] = set()
    kept: list[str] = []
    for tok in tokens:
        if len(tok) < 2 or tok in _LEXICAL_STOPWORDS or tok in seen:
            continue
        seen.add(tok)
        kept.append(tok)
        if len(kept) >= max_terms:
            break
    return " | ".join(kept)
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
        entry = by_id.get(item.chunk_id)
        if entry is None:
            entry = replace(item, rrf_score=0.0)
            by_id[item.chunk_id] = entry
        entry.dense_score = max(entry.dense_score, item.dense_score)
        entry.rrf_score += 1.0 / (k + rank)

    for rank, item in enumerate(lexical_ranked, start=1):
        entry = by_id.get(item.chunk_id)
        if entry is None:
            entry = replace(item, rrf_score=0.0)
            by_id[item.chunk_id] = entry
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


def _rows_to_chunks(rows: list[dict[str, Any]], *, is_dense: bool) -> list[RetrievedChunk]:
    return [
        RetrievedChunk(
            chunk_id=r["chunk_id"],
            document_id=r["document_id"],
            title=r["title"],
            slug=r["slug"],
            source_type=r["source_type"],
            source_url=r["source_url"],
            content=r["content"],
            token_count=r["token_count"],
            dense_score=float(r["dense_score"] or 0.0) if is_dense else 0.0,
            lexical_score=0.0 if is_dense else float(r["lexical_score"] or 0.0),
            metadata=r["metadata"] or {},
        )
        for r in rows
    ]


def _run_retrieval_pass(
    conn: psycopg.Connection,
    cur: psycopg.Cursor,
    *,
    query_vec: list[float],
    qtext: str,
    embedding_model: str,
    candidate_limit: int,
    source_type_filter: str | None,
    use_or_lexical: bool = False,
) -> tuple[list[RetrievedChunk], list[RetrievedChunk]]:
    filter_sql = "AND kd.source_type = %(source_type)s" if source_type_filter else ""
    ts_expr = (
        "to_tsquery('english', %(qtext)s)"
        if use_or_lexical
        else "websearch_to_tsquery('english', %(qtext)s)"
    )
    params: dict[str, Any] = {
        "qvec": query_vec,
        "qtext": qtext,
        "limit": candidate_limit,
        "embedding_model": embedding_model,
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
            ts_rank_cd(dc.search_vector, {ts_expr}) AS lexical_score
        FROM document_chunks dc
        JOIN knowledge_documents kd ON kd.id = dc.document_id
        WHERE kd.is_approved = TRUE
          AND dc.search_vector @@ {ts_expr}
          {filter_sql}
        ORDER BY lexical_score DESC
        LIMIT %(limit)s
    """

    dense_rows: list[dict[str, Any]] = []
    try:
        with conn.transaction():
            cur.execute(dense_sql, params)
            dense_rows = cur.fetchall()
    except psycopg.errors.UndefinedColumn:
        logger.warning(
            "Dense retrieval skipped: document_chunks.%s is missing (apply migration "
            "0012_gemini_embeddings.sql). Serving full-text results only.",
            VECTOR_COLUMN,
        )

    lexical_rows: list[dict[str, Any]] = []
    if qtext.strip():
        cur.execute(lexical_sql, params)
        lexical_rows = cur.fetchall()

    return _rows_to_chunks(dense_rows, is_dense=True), _rows_to_chunks(lexical_rows, is_dense=False)


def hybrid_retrieve_pg_with_diagnostics(
    query: str,
    embedder: EmbeddingProvider,
    top_k: int = 6,
    source_type_filter: str | None = None,
) -> tuple[list[RetrievedChunk], RetrievalDiagnostics]:
    """
    Execute controlled 3-attempt hybrid retrieval against PostgreSQL (pgvector + FTS):
    Attempt 1: Strict hybrid (with optional source_type_filter + websearch_to_tsquery)
    Attempt 2: If filtered Attempt 1 yields < 2 results, broaden to all approved sources
    Attempt 3: If lexical results are still empty, run explicit OR to_tsquery fallback
    """
    query_vec = embedder.embed_query(query)
    candidate_limit = max(12, top_k * 3)
    diag = RetrievalDiagnostics(
        initial_source_filter=source_type_filter,
        embedding_model=embedder.model_name,
    )

    with get_db_connection() as conn, conn.cursor() as cur:
        # Attempt 1: Strict hybrid
        dense_chunks, lexical_chunks = _run_retrieval_pass(
            conn,
            cur,
            query_vec=query_vec,
            qtext=query,
            embedding_model=embedder.model_name,
            candidate_limit=candidate_limit,
            source_type_filter=source_type_filter,
            use_or_lexical=False,
        )
        fused = reciprocal_rank_fusion(dense_chunks, lexical_chunks, top_n=candidate_limit)

        # Attempt 2: Broaden source_type_filter if strict filtered pass returned < 2 chunks
        if source_type_filter and len(fused) < 2:
            diag.broadened_source_filter = True
            diag.fallback_strategy = "broadened_unfiltered"
            dense_chunks, lexical_chunks = _run_retrieval_pass(
                conn,
                cur,
                query_vec=query_vec,
                qtext=query,
                embedding_model=embedder.model_name,
                candidate_limit=candidate_limit,
                source_type_filter=None,
                use_or_lexical=False,
            )
            fused = reciprocal_rank_fusion(dense_chunks, lexical_chunks, top_n=candidate_limit)

        # Attempt 3: Explicit OR lexical fallback if lexical_chunks is empty
        if not lexical_chunks:
            or_qtext = build_or_tsquery(query)
            if or_qtext:
                diag.used_or_lexical_fallback = True
                diag.fallback_strategy = (
                    "broadened_and_or_lexical" if diag.broadened_source_filter else "or_lexical_fallback"
                )
                _, or_lexical = _run_retrieval_pass(
                    conn,
                    cur,
                    query_vec=query_vec,
                    qtext=or_qtext,
                    embedding_model=embedder.model_name,
                    candidate_limit=candidate_limit,
                    source_type_filter=None if diag.broadened_source_filter else source_type_filter,
                    use_or_lexical=True,
                )
                lexical_chunks = or_lexical
                fused = reciprocal_rank_fusion(dense_chunks, lexical_chunks, top_n=candidate_limit)

    selected = rerank_chunks(query, fused, top_k=top_k)
    diag.dense_candidate_count = len(dense_chunks)
    diag.lexical_candidate_count = len(lexical_chunks)
    diag.final_candidate_count = len(selected)
    diag.compatible_embeddings_found = len(dense_chunks) > 0
    if not selected:
        diag.fallback_strategy = "none"

    logger.info(
        "rag_retrieval strategy=%s initial_filter=%s broadened=%s or_lexical=%s dense=%d lexical=%d final=%d model=%s",
        diag.fallback_strategy,
        diag.initial_source_filter,
        diag.broadened_source_filter,
        diag.used_or_lexical_fallback,
        diag.dense_candidate_count,
        diag.lexical_candidate_count,
        diag.final_candidate_count,
        diag.embedding_model,
    )
    return selected, diag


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
    selected, _diag = hybrid_retrieve_pg_with_diagnostics(
        query,
        embedder,
        top_k=top_k,
        source_type_filter=source_type_filter,
    )
    return selected
