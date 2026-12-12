-- Migration 0007: Structured resource documentation JSONB column on tools

ALTER TABLE "tools"
  ADD COLUMN IF NOT EXISTS "documentation" jsonb DEFAULT '{}'::jsonb NOT NULL;
