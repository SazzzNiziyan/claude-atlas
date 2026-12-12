-- Claude Atlas — Complete External Resource Integration & Source Coverage Migration

-- Expand tool_type enum to represent the unified catalogue (additive, non-destructive)
ALTER TYPE tool_type ADD VALUE IF NOT EXISTS 'framework';
ALTER TYPE tool_type ADD VALUE IF NOT EXISTS 'sdk';
ALTER TYPE tool_type ADD VALUE IF NOT EXISTS 'template';
ALTER TYPE tool_type ADD VALUE IF NOT EXISTS 'repository';
ALTER TYPE tool_type ADD VALUE IF NOT EXISTS 'documentation';
ALTER TYPE tool_type ADD VALUE IF NOT EXISTS 'course';

-- Extend sources table with scheduling, provider metadata, and honest coverage tracking
ALTER TABLE sources
  ADD COLUMN IF NOT EXISTS is_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS discovery_frequency text NOT NULL DEFAULT 'weekly',
  ADD COLUMN IF NOT EXISTS provider_kind text NOT NULL DEFAULT 'sitemap_xml',
  ADD COLUMN IF NOT EXISTS access_status text NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS discovered_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS imported_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_available_estimate integer,
  ADD COLUMN IF NOT EXISTS inaccessible_sections jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS last_discovery_status text NOT NULL DEFAULT 'never',
  ADD COLUMN IF NOT EXISTS last_error text,
  ADD COLUMN IF NOT EXISTS last_successful_sync_at timestamptz;

-- Extend tools table with rich detail metadata, official flag, popularity, availability, and FTS
ALTER TABLE tools
  ADD COLUMN IF NOT EXISTS external_id text,
  ADD COLUMN IF NOT EXISTS is_official boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS difficulty difficulty_level NOT NULL DEFAULT 'intermediate',
  ADD COLUMN IF NOT EXISTS prerequisites jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS permissions_notes text,
  ADD COLUMN IF NOT EXISTS examples jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS popularity_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS availability_status text NOT NULL DEFAULT 'available',
  ADD COLUMN IF NOT EXISTS search_vector tsvector GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(name, '') || ' ' || coalesce(tagline, '') || ' ' || coalesce(description, ''))
  ) STORED;

CREATE INDEX IF NOT EXISTS tools_fts_idx ON tools USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS tools_official_idx ON tools(is_official, publication_status);

-- Multi-source provenance tracking to deduplicate resources appearing on multiple websites
CREATE TABLE IF NOT EXISTS tool_source_provenance (
  tool_id uuid NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  external_url text NOT NULL,
  external_id text,
  last_verified_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tool_id, source_id)
);

-- Source synchronization history & coverage audit trail
CREATE TABLE IF NOT EXISTS source_discovery_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  triggered_by_id uuid REFERENCES users(id) ON DELETE SET NULL,
  status text NOT NULL,
  discovered_count integer NOT NULL DEFAULT 0,
  imported_count integer NOT NULL DEFAULT 0,
  duplicate_count integer NOT NULL DEFAULT 0,
  inaccessible_sections jsonb NOT NULL DEFAULT '[]'::jsonb,
  error_message text,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS source_discovery_logs_source_idx ON source_discovery_logs(source_id, started_at);
