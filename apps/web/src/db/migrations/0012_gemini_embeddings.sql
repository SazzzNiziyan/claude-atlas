-- Migration 0012: 768-d Gemini embedding column for RAG chunks (additive only).
--
-- The GenAI service now embeds with Google `gemini-embedding-001` at 768 dimensions.
-- The existing `embedding vector(1536)` column (OpenAI text-embedding-3-small) cannot
-- hold 768-d vectors, and vectors from different models must never be compared.
--
-- This migration deletes nothing:
--   * `embedding` (1536-d) and any vectors in it are kept as-is; the service no longer
--     reads or writes it. Drop it in a later migration once re-embedding is confirmed.
--   * New chunks are written to `embedding_768`, tagged with `embedding_model`.
--   * Retrieval only compares the query with rows whose `embedding_model` matches the
--     query model. Until existing chunks are re-embedded (python -m app.rag.reembed),
--     the dense half of hybrid search skips them; full-text retrieval still works.

ALTER TABLE "document_chunks" ADD COLUMN IF NOT EXISTS "embedding_768" vector(768);
ALTER TABLE "document_chunks" ADD COLUMN IF NOT EXISTS "embedding_model" text;

CREATE INDEX IF NOT EXISTS "document_chunks_embedding_768_hnsw_idx"
  ON "document_chunks" USING hnsw ("embedding_768" vector_cosine_ops);
