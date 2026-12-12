-- Claude Atlas — Initial PostgreSQL + pgvector Migration
-- Safe to run inside a transaction or via src/db/migrate.ts

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Enums
DO $$ BEGIN
  CREATE TYPE atlas_module AS ENUM ('discovery','education','creative_studio','development','automation','mastery');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE tool_type AS ENUM ('skill','plugin','mcp','connector','agent','workflow');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE pricing_model AS ENUM ('free','open_source','freemium','paid');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE verification_status AS ENUM ('pending','verified','rejected','archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE publication_status AS ENUM ('draft','in_review','published','archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE compatibility_surface AS ENUM ('claude_desktop','claude_code','claude_web','api','mcp_client','n8n');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE compatibility_status AS ENUM ('supported','partial','experimental','unsupported');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE source_type AS ENUM ('github','npm','pypi','docs','registry');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE content_type AS ENUM ('tutorial','article','course','learning_path','guide','creative_workflow');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE difficulty_level AS ENUM ('beginner','intermediate','advanced');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE progress_status AS ENUM ('not_started','in_progress','completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE moderation_status AS ENUM ('visible','flagged','hidden');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE submission_status AS ENUM ('pending','in_review','approved','changes_requested','rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE discovery_run_status AS ENUM ('queued','running','awaiting_approval','completed','failed','rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE review_queue_status AS ENUM ('pending','approved','rejected','needs_revision');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE guardrail_severity AS ENUM ('low','medium','high','critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. Users, Auth.js & RBAC
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  username text NOT NULL,
  email text NOT NULL,
  email_verified timestamptz,
  password_hash text,
  image text,
  bio text,
  headline text,
  website_url text,
  github_handle text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users(email);
CREATE UNIQUE INDEX IF NOT EXISTS users_username_idx ON users(username);

CREATE TABLE IF NOT EXISTS accounts (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL,
  provider text NOT NULL,
  provider_account_id text NOT NULL,
  refresh_token text,
  access_token text,
  expires_at integer,
  token_type text,
  scope text,
  id_token text,
  session_state text,
  PRIMARY KEY (provider, provider_account_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  session_token text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS verification_tokens (
  identifier text NOT NULL,
  token text NOT NULL,
  expires timestamptz NOT NULL,
  PRIMARY KEY (identifier, token)
);

CREATE TABLE IF NOT EXISTS roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS roles_slug_idx ON roles(slug);

CREATE TABLE IF NOT EXISTS permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL,
  description text
);
CREATE UNIQUE INDEX IF NOT EXISTS permissions_key_idx ON permissions(key);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS user_roles (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES users(id) ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_id)
);

-- 2. Categories, Sources, Tools, Versions, Compatibility, Tags
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name text NOT NULL,
  module atlas_module NOT NULL,
  description text,
  icon text,
  sort_order integer NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS categories_slug_idx ON categories(slug);
CREATE INDEX IF NOT EXISTS categories_module_idx ON categories(module);

CREATE TABLE IF NOT EXISTS sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  base_url text NOT NULL,
  source_type source_type NOT NULL,
  is_approved boolean NOT NULL DEFAULT false,
  trust_tier integer NOT NULL DEFAULT 1,
  last_fetched_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sources_trust_tier_check CHECK (trust_tier >= 1 AND trust_tier <= 5)
);
CREATE UNIQUE INDEX IF NOT EXISTS sources_base_url_idx ON sources(base_url);

CREATE TABLE IF NOT EXISTS tools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name text NOT NULL,
  tool_type tool_type NOT NULL,
  tagline text NOT NULL,
  description text NOT NULL,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  source_id uuid REFERENCES sources(id) ON DELETE SET NULL,
  author_id uuid REFERENCES users(id) ON DELETE SET NULL,
  official_url text NOT NULL,
  repo_url text,
  docs_url text,
  pricing_model pricing_model NOT NULL DEFAULT 'open_source',
  verification_status verification_status NOT NULL DEFAULT 'pending',
  publication_status publication_status NOT NULL DEFAULT 'draft',
  is_featured boolean NOT NULL DEFAULT false,
  install_command text,
  config_snippet jsonb,
  average_rating numeric(3,2) NOT NULL DEFAULT 0.00,
  rating_count integer NOT NULL DEFAULT 0,
  bookmark_count integer NOT NULL DEFAULT 0,
  evidence_summary text,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS tools_slug_idx ON tools(slug);
CREATE INDEX IF NOT EXISTS tools_type_status_idx ON tools(tool_type, publication_status);
CREATE INDEX IF NOT EXISTS tools_category_idx ON tools(category_id);
CREATE INDEX IF NOT EXISTS tools_featured_idx ON tools(is_featured);

CREATE TABLE IF NOT EXISTS tool_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_id uuid NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  version text NOT NULL,
  changelog text,
  min_claude_version text,
  schema_snapshot jsonb,
  released_at timestamptz NOT NULL DEFAULT now(),
  is_latest boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS tool_versions_unique_idx ON tool_versions(tool_id, version);
CREATE INDEX IF NOT EXISTS tool_versions_tool_idx ON tool_versions(tool_id);

CREATE TABLE IF NOT EXISTS tool_compatibility (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_id uuid NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  surface compatibility_surface NOT NULL,
  status compatibility_status NOT NULL DEFAULT 'supported',
  notes text
);
CREATE UNIQUE INDEX IF NOT EXISTS tool_compatibility_unique_idx ON tool_compatibility(tool_id, surface);

CREATE TABLE IF NOT EXISTS tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name text NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS tags_slug_idx ON tags(slug);

CREATE TABLE IF NOT EXISTS tool_tags (
  tool_id uuid NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (tool_id, tag_id)
);

-- 3. Tutorials Metadata & Learning Progress (Editorial docs live in Sanity)
CREATE TABLE IF NOT EXISTS tutorials_metadata (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  sanity_document_id text NOT NULL,
  sanity_revision text,
  content_type content_type NOT NULL,
  module atlas_module NOT NULL,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  title text NOT NULL,
  summary text NOT NULL,
  difficulty difficulty_level NOT NULL DEFAULT 'beginner',
  estimated_minutes integer NOT NULL DEFAULT 15,
  is_featured boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS tutorials_metadata_slug_idx ON tutorials_metadata(slug);
CREATE UNIQUE INDEX IF NOT EXISTS tutorials_metadata_sanity_id_idx ON tutorials_metadata(sanity_document_id);
CREATE INDEX IF NOT EXISTS tutorials_metadata_module_idx ON tutorials_metadata(module, content_type);

CREATE TABLE IF NOT EXISTS learning_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tutorial_metadata_id uuid NOT NULL REFERENCES tutorials_metadata(id) ON DELETE CASCADE,
  status progress_status NOT NULL DEFAULT 'in_progress',
  progress_percent integer NOT NULL DEFAULT 0,
  completed_steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  last_accessed_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CONSTRAINT learning_progress_percent_check CHECK (progress_percent >= 0 AND progress_percent <= 100)
);
CREATE UNIQUE INDEX IF NOT EXISTS learning_progress_user_tutorial_idx ON learning_progress(user_id, tutorial_metadata_id);

-- 4. Community Interactions
CREATE TABLE IF NOT EXISTS bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type text NOT NULL,
  tool_id uuid REFERENCES tools(id) ON DELETE CASCADE,
  tutorial_metadata_id uuid REFERENCES tutorials_metadata(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT bookmarks_target_check CHECK (
    (target_type = 'tool' AND tool_id IS NOT NULL AND tutorial_metadata_id IS NULL) OR
    (target_type = 'tutorial' AND tutorial_metadata_id IS NOT NULL AND tool_id IS NULL)
  )
);
CREATE INDEX IF NOT EXISTS bookmarks_user_idx ON bookmarks(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS bookmarks_user_tool_idx ON bookmarks(user_id, tool_id) WHERE tool_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS bookmarks_user_tutorial_idx ON bookmarks(user_id, tutorial_metadata_id) WHERE tutorial_metadata_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tool_id uuid NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  score integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ratings_score_check CHECK (score >= 1 AND score <= 5)
);
CREATE UNIQUE INDEX IF NOT EXISTS ratings_user_tool_idx ON ratings(user_id, tool_id);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tool_id uuid NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  pros text,
  cons text,
  moderation_status moderation_status NOT NULL DEFAULT 'visible',
  helpful_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reviews_tool_idx ON reviews(tool_id, moderation_status);
CREATE INDEX IF NOT EXISTS reviews_user_idx ON reviews(user_id);

CREATE TABLE IF NOT EXISTS submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submitter_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  submission_type tool_type NOT NULL,
  title text NOT NULL,
  proposed_slug text NOT NULL,
  payload jsonb NOT NULL,
  source_url text NOT NULL,
  status submission_status NOT NULL DEFAULT 'pending',
  reviewer_id uuid REFERENCES users(id) ON DELETE SET NULL,
  review_notes text,
  approved_tool_id uuid REFERENCES tools(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS submissions_status_idx ON submissions(status);
CREATE INDEX IF NOT EXISTS submissions_submitter_idx ON submissions(submitter_id);

CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type text NOT NULL,
  tool_id uuid REFERENCES tools(id) ON DELETE CASCADE,
  tutorial_metadata_id uuid REFERENCES tutorials_metadata(id) ON DELETE CASCADE,
  parent_id uuid,
  body text NOT NULL,
  is_reported boolean NOT NULL DEFAULT false,
  moderation_status moderation_status NOT NULL DEFAULT 'visible',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS comments_tool_idx ON comments(tool_id);
CREATE INDEX IF NOT EXISTS comments_tutorial_idx ON comments(tutorial_metadata_id);
CREATE INDEX IF NOT EXISTS comments_reported_idx ON comments(is_reported);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  notification_type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  link_url text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_user_read_idx ON notifications(user_id, is_read);

-- 5. Discovery, Review Queues, Agent Executions, Prompts, RAG, Evals, Guardrails, Audit
CREATE TABLE IF NOT EXISTS discovery_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  triggered_by_id uuid REFERENCES users(id) ON DELETE SET NULL,
  source_id uuid REFERENCES sources(id) ON DELETE SET NULL,
  query text NOT NULL,
  thread_id text NOT NULL,
  status discovery_run_status NOT NULL DEFAULT 'queued',
  discovered_count integer NOT NULL DEFAULT 0,
  error_message text,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS discovery_runs_thread_idx ON discovery_runs(thread_id);
CREATE INDEX IF NOT EXISTS discovery_runs_status_idx ON discovery_runs(status);

CREATE TABLE IF NOT EXISTS review_queues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  discovery_run_id uuid REFERENCES discovery_runs(id) ON DELETE CASCADE,
  submission_id uuid REFERENCES submissions(id) ON DELETE CASCADE,
  queue_type text NOT NULL,
  candidate_title text NOT NULL,
  candidate_payload jsonb NOT NULL,
  evidence jsonb NOT NULL,
  guardrail_summary jsonb,
  status review_queue_status NOT NULL DEFAULT 'pending',
  assigned_reviewer_id uuid REFERENCES users(id) ON DELETE SET NULL,
  decision_notes text,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS review_queues_status_idx ON review_queues(status, queue_type);
CREATE INDEX IF NOT EXISTS review_queues_discovery_idx ON review_queues(discovery_run_id);

CREATE TABLE IF NOT EXISTS agent_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid REFERENCES discovery_runs(id) ON DELETE SET NULL,
  thread_id text NOT NULL,
  agent_name text NOT NULL,
  graph_name text NOT NULL,
  step_name text NOT NULL,
  status text NOT NULL,
  input_summary jsonb,
  output_summary jsonb,
  langsmith_run_id text,
  latency_ms integer NOT NULL DEFAULT 0,
  error_message text,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS agent_executions_thread_idx ON agent_executions(thread_id);
CREATE INDEX IF NOT EXISTS agent_executions_agent_idx ON agent_executions(agent_name, started_at);

CREATE TABLE IF NOT EXISTS prompt_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt_key text NOT NULL,
  version integer NOT NULL,
  system_prompt text NOT NULL,
  model_tier text NOT NULL DEFAULT 'balanced',
  temperature numeric(3,2) NOT NULL DEFAULT 0.20,
  max_tokens integer NOT NULL DEFAULT 1536,
  is_active boolean NOT NULL DEFAULT true,
  created_by_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS prompt_versions_key_ver_idx ON prompt_versions(prompt_key, version);

CREATE TABLE IF NOT EXISTS knowledge_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type text NOT NULL,
  external_id text NOT NULL,
  slug text NOT NULL,
  title text NOT NULL,
  source_url text NOT NULL,
  content_hash text NOT NULL,
  is_approved boolean NOT NULL DEFAULT false,
  last_indexed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS knowledge_documents_external_idx ON knowledge_documents(source_type, external_id);
CREATE INDEX IF NOT EXISTS knowledge_documents_approved_idx ON knowledge_documents(is_approved);

CREATE TABLE IF NOT EXISTS document_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
  chunk_index integer NOT NULL,
  content text NOT NULL,
  token_count integer NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  embedding vector(1536),
  search_vector tsvector GENERATED ALWAYS AS (to_tsvector('english', coalesce(content, ''))) STORED,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS document_chunks_doc_idx ON document_chunks(document_id, chunk_index);
CREATE INDEX IF NOT EXISTS document_chunks_fts_idx ON document_chunks USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS document_chunks_embedding_hnsw_idx ON document_chunks USING hnsw (embedding vector_cosine_ops);

CREATE TABLE IF NOT EXISTS ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  agent_name text NOT NULL,
  model text NOT NULL,
  prompt_key text NOT NULL,
  prompt_version integer NOT NULL DEFAULT 1,
  input_tokens integer NOT NULL DEFAULT 0,
  output_tokens integer NOT NULL DEFAULT 0,
  cached_input_tokens integer NOT NULL DEFAULT 0,
  embedding_tokens integer NOT NULL DEFAULT 0,
  estimated_cost_usd numeric(10,6) NOT NULL DEFAULT 0.000000,
  latency_ms integer NOT NULL DEFAULT 0,
  cache_hit boolean NOT NULL DEFAULT false,
  langsmith_trace_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_usage_created_idx ON ai_usage(created_at);
CREATE INDEX IF NOT EXISTS ai_usage_model_idx ON ai_usage(model, agent_name);

CREATE TABLE IF NOT EXISTS evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset_name text NOT NULL,
  experiment_name text NOT NULL,
  metric_name text NOT NULL,
  score numeric(5,4) NOT NULL,
  passed boolean NOT NULL DEFAULT false,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  langsmith_experiment_id text,
  run_by_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS evaluations_dataset_idx ON evaluations(dataset_name, created_at);

CREATE TABLE IF NOT EXISTS guardrail_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  severity guardrail_severity NOT NULL DEFAULT 'medium',
  rule_name text NOT NULL,
  blocked boolean NOT NULL DEFAULT true,
  payload_excerpt text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS guardrail_events_type_idx ON guardrail_events(event_type, severity, created_at);

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text NOT NULL,
  ip_address text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_actor_idx ON audit_logs(actor_id, created_at);
CREATE INDEX IF NOT EXISTS audit_logs_resource_idx ON audit_logs(resource_type, resource_id);

CREATE TABLE IF NOT EXISTS system_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  description text,
  updated_by_id uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
