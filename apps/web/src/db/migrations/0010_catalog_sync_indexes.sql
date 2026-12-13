-- Migration 0010: indexes for catalogue-sync lookups at scale (additive only).
-- Without these, each upserted record scanned the whole tools table (~100k rows).

-- Adoption of pre-0009 seeded rows (canonical_key IS NULL) by external id.
CREATE INDEX IF NOT EXISTS "tools_legacy_external_id_idx"
  ON "tools" ("tool_type", lower("external_id")) WHERE "canonical_key" IS NULL;

-- Cross-source duplicate detection.
CREATE INDEX IF NOT EXISTS "tools_dedupe_key_idx"
  ON "tools" (("source_metadata"->>'dedupe_key')) WHERE "source_metadata" ? 'dedupe_key';

-- GitHub enrichment updates by repository.
CREATE INDEX IF NOT EXISTS "tools_repo_url_lower_idx" ON "tools" (lower("repo_url"));
