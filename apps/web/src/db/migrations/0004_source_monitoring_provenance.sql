-- Migration 0004: Source Data-Quality Monitoring, Licensing & Resource Origin Classification

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'resource_origin_kind') THEN
    CREATE TYPE resource_origin_kind AS ENUM (
      'official_anthropic',
      'third_party',
      'community',
      'open_source',
      'educational',
      'user_submitted'
    );
  END IF;
END$$;

ALTER TABLE sources
  ADD COLUMN IF NOT EXISTS validated_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rejected_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS broken_links_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS outdated_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS failed_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS api_quota_note text;

ALTER TABLE source_discovery_logs
  ADD COLUMN IF NOT EXISTS validated_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rejected_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS broken_links_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS failed_count integer NOT NULL DEFAULT 0;

ALTER TABLE tools
  ADD COLUMN IF NOT EXISTS license_spdx text,
  ADD COLUMN IF NOT EXISTS origin_kind resource_origin_kind NOT NULL DEFAULT 'community',
  ADD COLUMN IF NOT EXISTS discovered_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS tools_origin_kind_idx ON tools (origin_kind, publication_status);
CREATE INDEX IF NOT EXISTS tools_availability_idx ON tools (availability_status, publication_status);
