"""
Backfill 768-d Gemini vectors for existing RAG chunks.

    python -m app.rag.reembed            # embed every chunk lacking a current-model vector
    python -m app.rag.reembed --dry-run  # only report how many chunks need embedding

Uses the chunk text already stored in `document_chunks`, so no source is re-fetched.
Rows are updated in place (legacy 1536-d vectors are preserved). Each batch commits
separately, so an interrupted run can simply be restarted. Requires GEMINI_API_KEY.
"""

from __future__ import annotations

import argparse
import logging
import sys

from app.db import get_db_connection
from app.rag.embeddings import VECTOR_COLUMN, get_live_embedder
from app.rag.ingestion import reembed_document_chunks

logger = logging.getLogger("claude_atlas.genai.reembed")


def count_pending(cur, model_name: str) -> int:
    cur.execute(
        f"SELECT count(*)::int AS n FROM document_chunks "
        f"WHERE {VECTOR_COLUMN} IS NULL OR embedding_model IS DISTINCT FROM %s",
        (model_name,),
    )
    return int(cur.fetchone()["n"])


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--batch-size", type=int, default=100, help="chunks per batch (default 100)")
    parser.add_argument("--dry-run", action="store_true", help="report pending chunks without embedding")
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")

    embedder = get_live_embedder()
    total = 0
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            pending = count_pending(cur, embedder.model_name)
        logger.info("%d chunk(s) need %s vectors", pending, embedder.model_name)
        if args.dry_run or pending == 0:
            return 0
        while True:
            with conn.cursor() as cur:
                done = reembed_document_chunks(cur, embedder, limit=max(1, args.batch_size))
            conn.commit()
            if done == 0:
                break
            total += done
            logger.info("embedded %d / %d", total, pending)
    logger.info("done: %d chunk(s) embedded", total)
    return 0


if __name__ == "__main__":
    sys.exit(main())
