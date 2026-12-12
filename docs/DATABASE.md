# Claude Atlas — Database Architecture & Schema Reference

PostgreSQL (`pgvector/pgvector:pg17`) is the structured application database and vector retrieval store. **Sanity CMS** is the sole editorial source of truth for rich tutorial/article/course bodies; PostgreSQL stores only relational metadata (`tutorials_metadata`) referencing Sanity's `sanity_document_id`.

## Entity Groups (32 Tables)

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

## Running Migrations & Seeds
```bash
# Start Postgres + pgvector and Redis
docker compose up -d postgres redis

# Apply SQL migration (creates vector/pgcrypto extensions, enums, tables, and indexes)
pnpm db:migrate

# Seed roles, permissions, categories, approved sources, sample tools, and tutorial metadata
pnpm db:seed
```
