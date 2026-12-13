-- Migration 0009: Marketplace catalogue at scale (additive only).
--
-- * Persisted Marketly classification and Atlas Score so search, filtering,
--   sorting and pagination run in SQL instead of in memory.
-- * Source-attributed metrics (GitHub stars, installs), images, publisher data
--   and evidence-based publisher verification.
-- * Dedupe key and sync bookkeeping for incremental, resumable imports.
--
-- Every statement is additive and idempotent: ADD COLUMN IF NOT EXISTS with
-- constant defaults (no table rewrite on PostgreSQL 11+), CREATE ... IF NOT EXISTS.
-- No existing column, row or constraint is modified or removed.

ALTER TABLE "tools"
  ADD COLUMN IF NOT EXISTS "canonical_key" text,
  ADD COLUMN IF NOT EXISTS "image_url" text,
  ADD COLUMN IF NOT EXISTS "publisher_name" text,
  ADD COLUMN IF NOT EXISTS "publisher_url" text,
  ADD COLUMN IF NOT EXISTS "publisher_avatar_url" text,
  ADD COLUMN IF NOT EXISTS "github_stars" integer,
  ADD COLUMN IF NOT EXISTS "install_count" bigint,
  ADD COLUMN IF NOT EXISTS "install_count_source" text,
  ADD COLUMN IF NOT EXISTS "upstream_updated_at" timestamp with time zone,
  ADD COLUMN IF NOT EXISTS "publisher_verification" text NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS "verification_evidence" jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "source_metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS "marketly_categories" text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS "atlas_score" smallint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "marketly_indexed_at" timestamp with time zone,
  ADD COLUMN IF NOT EXISTS "last_seen_at" timestamp with time zone;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tools_publisher_verification_check') THEN
    ALTER TABLE "tools"
      ADD CONSTRAINT "tools_publisher_verification_check"
      CHECK ("publisher_verification" IN ('official', 'community', 'unverified'));
  END IF;
END $$;

-- Dedupe key: unique only where set (all existing rows start NULL, so no conflicts).
CREATE UNIQUE INDEX IF NOT EXISTS "tools_canonical_key_idx"
  ON "tools" ("canonical_key") WHERE "canonical_key" IS NOT NULL;

-- Marketplace query paths (filters + each sort order).
CREATE INDEX IF NOT EXISTS "tools_marketly_categories_idx" ON "tools" USING GIN ("marketly_categories");
CREATE INDEX IF NOT EXISTS "tools_market_quality_idx"
  ON "tools" ("tool_type", "atlas_score" DESC, "name") WHERE "publication_status" = 'published';
CREATE INDEX IF NOT EXISTS "tools_market_installs_idx"
  ON "tools" ("tool_type", "install_count" DESC NULLS LAST) WHERE "publication_status" = 'published';
CREATE INDEX IF NOT EXISTS "tools_market_stars_idx"
  ON "tools" ("tool_type", "github_stars" DESC NULLS LAST) WHERE "publication_status" = 'published';
CREATE INDEX IF NOT EXISTS "tools_market_updated_idx"
  ON "tools" ("tool_type", "upstream_updated_at" DESC NULLS LAST) WHERE "publication_status" = 'published';
CREATE INDEX IF NOT EXISTS "tools_publisher_verification_idx"
  ON "tools" ("publisher_verification", "tool_type");
CREATE INDEX IF NOT EXISTS "tools_marketly_reindex_idx"
  ON "tools" ("marketly_indexed_at" NULLS FIRST);

-- One row per connector run, with honest counts.
CREATE TABLE IF NOT EXISTS "catalog_sync_runs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "source_key" text NOT NULL,
  "status" text NOT NULL DEFAULT 'running',
  "started_at" timestamp with time zone NOT NULL DEFAULT now(),
  "finished_at" timestamp with time zone,
  "discovered_count" integer NOT NULL DEFAULT 0,
  "inserted_count" integer NOT NULL DEFAULT 0,
  "updated_count" integer NOT NULL DEFAULT 0,
  "unchanged_count" integer NOT NULL DEFAULT 0,
  "duplicate_count" integer NOT NULL DEFAULT 0,
  "rejected_count" integer NOT NULL DEFAULT 0,
  "failed_count" integer NOT NULL DEFAULT 0,
  "notes" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "error" text,
  CONSTRAINT "catalog_sync_runs_status_check" CHECK ("status" IN ('running', 'completed', 'partial', 'failed'))
);
CREATE INDEX IF NOT EXISTS "catalog_sync_runs_source_idx" ON "catalog_sync_runs" ("source_key", "started_at" DESC);

-- Resume points for long imports (cursor, page, sitemap offset, search partition...).
CREATE TABLE IF NOT EXISTS "catalog_sync_checkpoints" (
  "source_key" text PRIMARY KEY NOT NULL,
  "cursor" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
