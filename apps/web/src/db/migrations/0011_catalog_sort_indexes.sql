-- Migration 0011: sort indexes for the public catalogue listings (additive only).
--
-- The homepage and Marketly order published tools by the default "popular" ranking
-- and by recency. With no matching index, every request read and sorted the whole
-- published catalogue (~180k rows, ~500 MB of heap) to return 36-500 rows.
-- Measured locally on the full catalogue (EXPLAIN ANALYZE, warm cache):
--   popular ranking, LIMIT 500: 168 ms -> 0.6 ms
--   popular ranking, LIMIT 200: 211 ms -> 0.2 ms
--   recent,          LIMIT 36:   90 ms -> 0.06 ms
-- Each index is ~9 MB. Partial on published rows, matching every listing query.
--
-- Not CONCURRENTLY: the migration runner applies each file in a transaction.
-- The build briefly blocks writes to `tools` (catalogue sync / admin only);
-- reads are unaffected.

CREATE INDEX IF NOT EXISTS "tools_popular_rank_idx"
  ON "tools" ("is_featured" DESC, "atlas_score" DESC, "popularity_score" DESC, "average_rating" DESC, "id")
  WHERE "publication_status" = 'published';

CREATE INDEX IF NOT EXISTS "tools_recent_idx"
  ON "tools" ("verified_at" DESC, "created_at" DESC, "id")
  WHERE "publication_status" = 'published';
