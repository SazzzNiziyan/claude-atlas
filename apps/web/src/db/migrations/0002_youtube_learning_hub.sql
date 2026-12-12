-- Claude Atlas — YouTube Research & Video Learning Hub Extension Migration

DO $$ BEGIN
  CREATE TYPE channel_classification AS ENUM ('official', 'community');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE video_domain AS ENUM ('claude_ecosystem', 'ai_development', 'automation', 'creative_applications', 'software_engineering');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE video_availability AS ENUM ('available', 'unavailable', 'private', 'deleted', 'age_restricted', 'embed_disabled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE learning_step_format AS ENUM ('video', 'documentation', 'tutorial', 'tool_setup', 'project', 'assessment');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS video_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  youtube_channel_id text NOT NULL,
  handle text,
  name text NOT NULL,
  channel_url text NOT NULL,
  description text NOT NULL DEFAULT '',
  official_classification channel_classification NOT NULL DEFAULT 'community',
  topics_covered jsonb NOT NULL DEFAULT '[]'::jsonb,
  last_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS video_channels_yt_id_idx ON video_channels(youtube_channel_id);

CREATE TABLE IF NOT EXISTS video_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name text NOT NULL,
  domain video_domain NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS video_categories_slug_idx ON video_categories(slug);
CREATE INDEX IF NOT EXISTS video_categories_domain_idx ON video_categories(domain);

CREATE TABLE IF NOT EXISTS video_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name text NOT NULL,
  category_id uuid NOT NULL REFERENCES video_categories(id) ON DELETE CASCADE,
  description text
);
CREATE UNIQUE INDEX IF NOT EXISTS video_topics_slug_idx ON video_topics(slug);
CREATE INDEX IF NOT EXISTS video_topics_category_idx ON video_topics(category_id);

CREATE TABLE IF NOT EXISTS videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  youtube_video_id text NOT NULL,
  slug text NOT NULL,
  canonical_url text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  why_useful text NOT NULL,
  prerequisites jsonb NOT NULL DEFAULT '[]'::jsonb,
  thumbnail_url text NOT NULL,
  channel_id uuid NOT NULL REFERENCES video_channels(id) ON DELETE RESTRICT,
  category_id uuid REFERENCES video_categories(id) ON DELETE SET NULL,
  duration_seconds integer,
  duration_label text,
  published_at timestamptz,
  difficulty difficulty_level NOT NULL DEFAULT 'beginner',
  is_featured boolean NOT NULL DEFAULT false,
  is_official boolean NOT NULL DEFAULT false,
  popularity_score integer NOT NULL DEFAULT 0,
  availability_status video_availability NOT NULL DEFAULT 'available',
  embedding_allowed boolean NOT NULL DEFAULT true,
  transcript_available boolean NOT NULL DEFAULT false,
  transcript_summary text,
  provenance_source text NOT NULL DEFAULT 'youtube_oembed',
  review_status review_queue_status NOT NULL DEFAULT 'pending',
  publication_status publication_status NOT NULL DEFAULT 'draft',
  search_vector tsvector GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(why_useful, ''))
  ) STORED,
  last_checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT videos_yt_id_format CHECK (char_length(youtube_video_id) >= 6 AND char_length(youtube_video_id) <= 32)
);
CREATE UNIQUE INDEX IF NOT EXISTS videos_yt_id_idx ON videos(youtube_video_id);
CREATE UNIQUE INDEX IF NOT EXISTS videos_slug_idx ON videos(slug);
CREATE INDEX IF NOT EXISTS videos_pub_review_idx ON videos(publication_status, review_status, difficulty);
CREATE INDEX IF NOT EXISTS videos_channel_idx ON videos(channel_id);
CREATE INDEX IF NOT EXISTS videos_fts_idx ON videos USING GIN (search_vector);

CREATE TABLE IF NOT EXISTS video_topic_links (
  video_id uuid NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  topic_id uuid NOT NULL REFERENCES video_topics(id) ON DELETE CASCADE,
  PRIMARY KEY (video_id, topic_id)
);

CREATE TABLE IF NOT EXISTS video_playlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  difficulty difficulty_level NOT NULL DEFAULT 'beginner',
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS video_playlists_slug_idx ON video_playlists(slug);

CREATE TABLE IF NOT EXISTS video_playlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id uuid NOT NULL REFERENCES video_playlists(id) ON DELETE CASCADE,
  video_id uuid NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS video_playlist_items_unique_idx ON video_playlist_items(playlist_id, video_id);

CREATE TABLE IF NOT EXISTS video_learning_paths (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  difficulty difficulty_level NOT NULL DEFAULT 'beginner',
  estimated_minutes integer NOT NULL DEFAULT 60,
  prerequisites jsonb NOT NULL DEFAULT '[]'::jsonb,
  project_recommendation text,
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS video_learning_paths_slug_idx ON video_learning_paths(slug);

CREATE TABLE IF NOT EXISTS video_learning_path_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learning_path_id uuid NOT NULL REFERENCES video_learning_paths(id) ON DELETE CASCADE,
  step_key text NOT NULL,
  step_order integer NOT NULL,
  step_format learning_step_format NOT NULL,
  title text NOT NULL,
  instructions text NOT NULL,
  video_id uuid REFERENCES videos(id) ON DELETE SET NULL,
  tutorial_metadata_id uuid REFERENCES tutorials_metadata(id) ON DELETE SET NULL,
  tool_id uuid REFERENCES tools(id) ON DELETE SET NULL,
  external_doc_url text
);
CREATE UNIQUE INDEX IF NOT EXISTS video_lp_steps_unique_idx ON video_learning_path_steps(learning_path_id, step_key);

CREATE TABLE IF NOT EXISTS video_tutorial_links (
  video_id uuid NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  tutorial_metadata_id uuid NOT NULL REFERENCES tutorials_metadata(id) ON DELETE CASCADE,
  PRIMARY KEY (video_id, tutorial_metadata_id)
);

CREATE TABLE IF NOT EXISTS video_tool_links (
  video_id uuid NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  tool_id uuid NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  PRIMARY KEY (video_id, tool_id)
);

CREATE TABLE IF NOT EXISTS video_verification_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  availability_status video_availability NOT NULL,
  embedding_allowed boolean NOT NULL,
  http_status integer,
  notes text,
  checked_by_id uuid REFERENCES users(id) ON DELETE SET NULL,
  checked_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS video_verification_history_video_idx ON video_verification_history(video_id, checked_at);

CREATE TABLE IF NOT EXISTS video_discovery_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  triggered_by_id uuid REFERENCES users(id) ON DELETE SET NULL,
  provider text NOT NULL,
  query text NOT NULL,
  status discovery_run_status NOT NULL DEFAULT 'queued',
  discovered_count integer NOT NULL DEFAULT 0,
  duplicate_count integer NOT NULL DEFAULT 0,
  error_message text,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS video_discovery_runs_status_idx ON video_discovery_runs(status, started_at);

CREATE TABLE IF NOT EXISTS user_video_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  video_id uuid NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS user_video_bookmarks_unique_idx ON user_video_bookmarks(user_id, video_id);

CREATE TABLE IF NOT EXISTS user_video_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  video_id uuid NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  status progress_status NOT NULL DEFAULT 'in_progress',
  progress_percent integer NOT NULL DEFAULT 0,
  last_watched_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CONSTRAINT user_video_progress_pct_check CHECK (progress_percent >= 0 AND progress_percent <= 100)
);
CREATE UNIQUE INDEX IF NOT EXISTS user_video_progress_unique_idx ON user_video_progress(user_id, video_id);

CREATE TABLE IF NOT EXISTS user_learning_path_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  learning_path_id uuid NOT NULL REFERENCES video_learning_paths(id) ON DELETE CASCADE,
  completed_step_keys jsonb NOT NULL DEFAULT '[]'::jsonb,
  progress_percent integer NOT NULL DEFAULT 0,
  last_accessed_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CONSTRAINT user_lp_progress_pct_check CHECK (progress_percent >= 0 AND progress_percent <= 100)
);
CREATE UNIQUE INDEX IF NOT EXISTS user_lp_progress_unique_idx ON user_learning_path_progress(user_id, learning_path_id);
