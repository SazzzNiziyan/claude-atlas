# Claude Atlas — Database Architecture & Schema Reference

PostgreSQL (`pgvector/pgvector:pg17`) is the structured application database and vector retrieval store. **Sanity CMS** is the sole editorial source of truth for rich tutorial/article/course bodies; PostgreSQL stores only relational metadata (`tutorials_metadata`) referencing Sanity's `sanity_document_id`.

## Entity Groups (34 Tables)

### 1. Identity, Auth.js & RBAC
- `users`, `accounts`, `sessions`, `verification_tokens`: Core user accounts and Auth.js adapters. Password-based login stores salted `scrypt` hashes (`salt:hash`).
- `roles`, `permissions`, `role_permissions`, `user_roles`: Normalized Role-Based Access Control (`member`, `contributor`, `moderator`, `admin`).

### 2. Discovery & Marketplace Catalog
- `categories`: Categorizes items across `discovery`, `education`, `creative_studio`, `development`, `automation`, and `mastery`.
- `sources`: Approved external discovery registries (`is_approved`, `trust_tier` 1–5).
- `tools`: Core directory entries (`skill`, `plugin`, `mcp`, `connector`, `agent`, `workflow`) with `verification_status` and `publication_status`.
- `tool_versions`: Semantic version history, changelogs, and schema snapshots.
- `tool_compatibility`: Surface matrix (`claude_desktop`, `claude_code`, `claude_web`, `api`, `mcp_client`, `n8n`).
- `tags`, `tool_tags`: Many-to-many taxonomy tags.

### 3. Education Metadata & Progress
- `tutorials_metadata`: Lightweight index pointing to Sanity (`sanity_document_id`, `slug`, `difficulty`, `estimated_minutes`). **No editorial body is duplicated here.**
- `learning_progress`: Per-user completion state (`0`–`100%` check constraint) and completed step keys.

### 4. Community & Moderation
- `bookmarks`: Mutually exclusive polymorphic check constraint (`tool_id` XOR `tutorial_metadata_id`) with partial unique indexes.
- `ratings`: 1–5 integer score constraint per `(user_id, tool_id)`.
- `reviews`: Long-form pros/cons reviews with `moderation_status`.
- `submissions`: Community tool/agent/workflow submissions awaiting moderation.
- `comments`: Threaded comments with reporting flag (`is_reported`) and moderation state.
- `notifications`: User inbox notifications.

### 5. Automated Discovery, RAG, Guardrails, Evals & Audit
- `discovery_runs`: Tracks LangGraph discovery invocations and checkpoint `thread_id`.
- `review_queues`: Human-in-the-loop approval items holding `evidence` and `guardrail_summary`.
- `agent_executions`: Per-node execution trace, latency, and `langsmith_run_id`.
- `prompt_versions`: Versioned system prompts, model tiers, temperatures, and token caps.
- `knowledge_documents`: Approved sources indexed into RAG (`content_hash` prevents redundant re-embedding).
- `document_chunks`: Stores chunk text, `token_count`, `embedding vector(1536)` with an **HNSW** cosine index (`vector_cosine_ops`), and a generated `tsvector` `search_vector` with a **GIN** index for hybrid search.
- `ai_usage`: Token counts (including `cached_input_tokens`), estimated USD cost, latency, and semantic cache hits.
- `evaluations`: Reproducible evaluation experiment scores and pass/fail thresholds.
- `guardrail_events`: Hard and soft guardrail triggers (`ssrf_blocked`, `prompt_injection`, `rate_limited`, `budget_exceeded`, etc.).
- `audit_logs`: Immutable security/governance trail for approvals, role changes, and config edits.
- `system_settings`: JSONB platform configuration values.

### 6. YouTube Research & Video Learning Hub (`0002_youtube_learning_hub.sql` — 16 Tables)
- `video_channels`: Verified official and community YouTube channels (`youtube_channel_id` unique, `official_classification`, `last_verified_at`).
- `video_categories` & `video_topics` & `video_topic_links`: 5-domain topic taxonomy (`claude_ecosystem`, `ai_development`, `automation`, `creative_applications`, `software_engineering`).
- `videos`: Canonical YouTube metadata (`youtube_video_id` unique, `availability_status`, `embedding_allowed`, `transcript_available`, `provenance_source`, `review_status`, `publication_status`, GIN `search_vector`). Full video files are never stored.
- `video_playlists` & `video_playlist_items`: Curated video sequences.
- `video_learning_paths` & `video_learning_path_steps`: Multi-format curriculum steps (`video`, `documentation`, `tutorial`, `tool_setup`, `project`, `assessment`).
- `video_tutorial_links` & `video_tool_links`: Cross-links between videos, written tutorials, and tools.
- `video_verification_history` & `video_discovery_runs`: Audit trail of live oEmbed/API checks and discovery runs.
- `user_video_bookmarks`, `user_video_progress`, `user_learning_path_progress`: Authenticated learner bookmarks and 0–100% progress tracking.

### 7. Complete External Resource Catalogue (`0003_external_ecosystem_catalogue.sql` — 2 New Tables + Extensions)
- Extended `tool_type` enum with `framework`, `sdk`, `template`, `repository`, `documentation`, `course`.
- Extended `sources` with coverage telemetry & scheduler metadata: `is_enabled`, `discovery_frequency`, `provider_kind`, `access_status`, `discovered_count`, `imported_count`, `total_available_estimate`, `inaccessible_sections`, `last_discovery_status`, `last_error`, `last_successful_sync_at`.
- Extended `tools` with `external_id`, `is_official`, `difficulty`, `prerequisites`, `permissions_notes`, `examples`, `popularity_score`, `availability_status`, and a weighted GIN-indexed `tsvector` `search_vector`.
- `tool_source_provenance`: Many-to-many attribution joining deduplicated tools with every upstream source (`external_url`, `external_id`, `last_verified_at`).
- `source_discovery_logs`: Per-sync audit records storing discovered, imported, duplicate, and restricted/inaccessible section telemetry.

### 8. Source Monitoring, Licensing & Origin Classification (`0004_source_monitoring_provenance.sql`)
- New enum `resource_origin_kind`: `official_anthropic`, `third_party`, `community`, `open_source`, `educational`, `user_submitted`.
- `tools`: `license_spdx` (nullable SPDX id), `origin_kind` (NOT NULL, default `community`; moderator-approved submissions are stored as `user_submitted`), `discovered_at`; indexes `tools_origin_kind_idx (origin_kind, publication_status)` and `tools_availability_idx (availability_status, publication_status)`.
- `sources`: data-quality counters `validated_count`, `rejected_count`, `broken_links_count`, `outdated_count`, `failed_count`, plus `api_quota_note`.
- `source_discovery_logs`: per-run `validated_count`, `rejected_count`, `broken_links_count`, `failed_count`.
- History: added in `724f280`, accidentally reverted in `99c4cbb`, restored 2026-12-12. Every statement is `IF NOT EXISTS`-guarded, so it is safe on databases that applied it during the 6 minutes it originally existed.
- Now populated by `services/genai/app/sources/{connectors,pipeline,scheduler}.py` and `apps/web/src/db/seed.ts` across 1,249 harvested resources (136 SPDX-licensed GitHub repositories, full `origin_kind` taxonomy) and 13 external sources (`validated_count`, `rejected_count`, `broken_links_count`, `outdated_count`, `failed_count`, `api_quota_note`).
- Note on fixtures: dev demo accounts and fictional sample tools are opt-in only via `SEED_DEV_FIXTURES=true` (and refused in `NODE_ENV=production`) so production databases contain strictly verified external and community-submitted records.

## Migration Workflow (read before changing the schema)
1. Add a new numbered file `apps/web/src/db/migrations/000N_<name>.sql`. Make every statement idempotent (`IF NOT EXISTS`, `DO $$ … IF NOT EXISTS (SELECT 1 FROM pg_type …)`, `ALTER TYPE … ADD VALUE IF NOT EXISTS`). Never edit, rename or delete a migration that may have been applied: `migrate.ts` records applied files by **filename** in `_atlas_migrations`.
2. Mirror the change in `apps/web/src/db/schema.ts` in the same commit.
3. `drizzle-kit generate` writes to `apps/web/drizzle-generated/` (gitignored) and is only a reference; it is never applied.
4. Verify with the live drift test (`RUN_DB_INTEGRATION=1 pnpm test` against a throwaway DB, see `docs/DEPLOYMENT.md`). CI's `db-integration` job fails if any Drizzle table, column, NOT NULL or enum value disagrees with the migrated database.
5. Integrity rules currently enforced in code rather than constraints (one review per user per tool, one report per reporter per comment, review-queue decide-once, last-admin guard) are described in `ARCHITECTURE_DECISIONS.md` ADR-012.

## Running Migrations & Seeds
```bash
# Start Postgres + pgvector and Redis
docker compose up -d postgres redis

# Apply SQL migration (creates vector/pgcrypto extensions, enums, tables, and indexes)
pnpm db:migrate

# Seed roles, permissions, categories, approved sources, sample tools, and tutorial metadata
pnpm db:seed
```
