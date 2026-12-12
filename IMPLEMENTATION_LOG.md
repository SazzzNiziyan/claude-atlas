# IMPLEMENTATION_LOG.md

Chronological engineering log of all stages built in **Claude Atlas**.

---

## Core Platform (Commits `53abdce` → `37aa17e`)
- **Stage 1 (`53abdce`)**: Monorepo, Docker Compose, `.env.example`, CI pipeline, mentor docs.
- **Stage 2 (`3d844c6`)**: 32-table PostgreSQL + `pgvector` schema, `0001_initial.sql`, seed script, Sanity Studio schemas, GROQ client.
- **Stage 3 (`5e253b8`)**: FastAPI GenAI service, hybrid pgvector+FTS RAG, hard/soft guardrails, cost optimization, 7-node LangGraph Discovery w/ HITL `interrupt()`, UserAssistant, evals, Redis worker.
- **Stage 4 (`581015f`)**: Read-only MCP server (`services/mcp`) and standalone A2A agent (`services/a2a`).
- **Stages 5–7 (`37aa17e`)**: Warm ivory/terracotta/charcoal editorial UI, Auth.js v5 + RBAC, Marketplace, Community, Dashboard, Admin Console, Vitest & Playwright E2E verification.

---

## YouTube Research & Video Learning Hub Extension
**Date**: 2026-12-12

### Files Added / Modified
- **Database & Seed**:
  - `apps/web/src/db/migrations/0002_youtube_learning_hub.sql` — 16 tables (`video_channels`, `video_categories`, `video_topics`, `videos` w/ GIN FTS `search_vector`, `video_topic_links`, `video_playlists`, `video_playlist_items`, `video_learning_paths`, `video_learning_path_steps`, `video_tutorial_links`, `video_tool_links`, `video_verification_history`, `video_discovery_runs`, `user_video_bookmarks`, `user_video_progress`, `user_learning_path_progress`).
  - `apps/web/src/db/schema.ts`, `apps/web/src/db/seed.ts`, `apps/web/src/db/__tests__/schema.test.ts` — Seeded 12 real YouTube videos verified via YouTube oEmbed & official Atom RSS feeds.
- **GenAI YouTube Discovery, Availability & RAG**:
  - `services/genai/app/youtube/{__init__,providers,discovery}.py` — `YouTubeDataAPIProvider`, `PublicYouTubeProvider` (oEmbed + official Atom RSS), `YouTubeSearchCache`, `discover_youtube_videos`, `recheck_video_availability`, `ingest_video_to_rag`, `recommend_indexed_videos`.
  - `services/genai/app/rag/pipeline.py`, `services/genai/app/graphs/assistant_graph.py`, `services/genai/app/main.py` — Grounded video recommendations + `/v1/videos/{discover,recheck,ingest-rag}` endpoints.
  - `services/genai/tests/test_youtube.py` — URL/SSRF validation, cached discovery, availability fallback, assistant video recommendation, and auth tests.
- **Web Video Learning Hub & APIs**:
  - `apps/web/src/lib/videos.ts`, `apps/web/src/components/videos/{YouTubePlayer,VideoCard,VideoDetailInteractions,LearningPathChecklist}.tsx`
  - `apps/web/src/app/videos/{page,[slug]/page,topics/page,topics/[slug]/page,learning-paths/page,creators/page,playlists/page,search/page}.tsx`
  - `apps/web/src/app/api/{search,videos/bookmark,videos/progress,videos/learning-path-progress,admin/videos/discover,admin/videos/manage}/route.ts`
  - `apps/web/src/components/layout/{SiteHeader,SiteFooter}.tsx`, `apps/web/src/components/assistant/AssistantWorkspace.tsx`, `apps/web/src/components/admin/AdminConsoleClient.tsx`, `apps/web/src/app/admin/page.tsx`, `apps/web/src/app/dashboard/page.tsx`
- **MCP Extension**:
  - `services/mcp/src/{repository,server}.py`, `services/mcp/tests/test_mcp_server.py` — Added read-only `search_videos` and `get_video_details`.

---

## Final Audit & Hardening Pass
**Date**: 2026-12-12
- Added `apps/web/src/app/api/webhooks/sanity/route.ts` (HMAC-SHA256 verified Sanity → PostgreSQL `tutorials_metadata` + RAG sync) and `apps/sanity/tsconfig.json`.
- Added `PostgresSaver` checkpointing (`get_default_checkpointer()` w/ `MemorySaver` fallback) in `services/genai/app/graphs/discovery_graph.py` and `langsmith.Client` experiment dataset registration in `services/genai/app/evals/runner.py`.
- Added Platform Analytics, Sanity CMS status, System Settings editor, Video-to-Tutorial linking, Audit Log viewer in `/admin`, `/automation/[slug]`, and global search button in `SiteHeader`.
- Added `apps/web/src/app/api/__tests__/security-and-api.test.ts` (401/403 RBAC, HTTPS URL validation, Sanity HMAC verification, `/api/search`).
- Verified cleanly: `next build` (50 routes), `tsc --noEmit`, `eslint .`, `vitest` (11/11), Playwright Chromium E2E (4/4), `ruff check`, `pytest` (21/21 across GenAI, MCP, and A2A).

---

## Complete External Resource Integration
**Date**: 2026-12-12

### Files Added / Modified
- **Database & Verified Harvest**:
  - `apps/web/src/db/migrations/0003_external_ecosystem_catalogue.sql`, `apps/web/src/db/schema.ts`, `apps/web/src/db/__tests__/schema.test.ts`
  - `apps/web/src/db/data/verified_ecosystem_catalog.json` — 639 deduplicated verified resources across 11 official & community sources (`50` cross-source duplicates removed).
  - `apps/web/src/db/seed.ts` — Upserts all 11 sources with real coverage telemetry, initial `source_discovery_logs`, 645 total `tools` (6 core + 639 harvested), `tool_source_provenance`, `tool_compatibility`, and `tags`.
- **GenAI External Source Connectors & Sync Pipeline**:
  - `services/genai/app/sources/{__init__,connectors,pipeline}.py` — `robots.txt`-compliant connectors (`fetch_claude_plugins_official`, `fetch_anthropic_skills_repo`, `fetch_mcp_official_servers`, `fetch_academy_courses`, `fetch_claude_marketplace`, `fetch_docs_anthropic_llms`, `fetch_claude_code_docs`, `fetch_claudemarket_api`, `fetch_smithery_registry`, `fetch_sitemap_directory`), `deduplicate_candidates`, `sync_external_source`, `verify_published_tool_links`.
  - `services/genai/scripts/harvest_verified_catalog.py`, `services/genai/app/main.py` (`/v1/sources/sync`, `/v1/sources/verify-links`), `services/genai/tests/test_sources.py`.
- **Catalog, Discovery, Academy & Admin UI/API**:
  - `apps/web/src/lib/catalog.ts`, `apps/web/src/components/catalog/ToolCard.tsx`, `apps/web/src/app/discover/page.tsx`, `apps/web/src/app/discover/[slug]/page.tsx`, `apps/web/src/app/discover/compare/page.tsx`
  - `apps/web/src/app/learn/page.tsx` — Official Claude Academy section (`academy.claude.com` metadata + external course links).
  - `apps/web/src/app/api/search/route.ts`, `apps/web/src/app/videos/search/page.tsx`
  - `apps/web/src/app/api/admin/sources/route.ts`, `apps/web/src/app/admin/page.tsx`, `apps/web/src/components/admin/AdminConsoleClient.tsx`
- **Tests & Docs**: `apps/web/src/app/api/__tests__/security-and-api.test.ts`, `apps/web/e2e/smoke.spec.ts`, `docs/DATABASE.md`, and all mentor documentation.

---

## Complete UI/UX Improvement & Dark Mode Redesign
**Date**: 2026-12-12

### Files Added / Modified
- **Design Tokens & Theme System**:
  - `apps/web/src/app/globals.css` — WCAG 2.2 AA Light (`#F5F1E8` canvas, `#FFFFFF` surface, `#242321` ink, `#635F59` secondary ink, `#B95032` solid accent) & Dark (`#171717` canvas, `#232323` surface, `#2B2B2B` elevated, `#F5F3EF` ink, `#AAA49C` secondary, `#E58B6B` accent) tokens + `@custom-variant dark` + `@theme inline` + reduced-motion CSS.
  - `apps/web/src/components/theme/ThemeProvider.tsx`, `apps/web/src/app/api/preferences/route.ts`, `apps/web/src/app/layout.tsx` (zero-FOUC `<head>` blocking initializer + `#main-content` skip link).
- **Navigation & Footer**:
  - `apps/web/src/components/layout/{SiteHeaderClient,SiteHeader,SiteFooter}.tsx` — 6-group mega-dropdown navbar, single-line desktop triggers (`whitespace-nowrap`), accessible expandable mobile drawer, search & theme switcher.
- **Standardized Primitives & Pages**:
  - `apps/web/src/components/ui/{button,primitives,code-block,motion-reveal}.tsx` — Standardized `Select`, `Breadcrumbs`, `AlertBanner`, `ProgressBar`, `EmptyState`, `Skeleton`, `CodeBlock`, reduced-motion support.
  - Migrated all pages & interactive components (`/`, `/discover*`, `/learn*` w/ `65ch` reading width + sticky TOC sidebar, `/videos*`, `/creative-studio`, `/development`, `/automation`, `/mastery`, `/marketplace*`, `/community*`, `/assistant`, `/dashboard` w/ theme selector, `/admin` w/ source & queue table filtering).
- **Verification**: Updated `security-and-api.test.ts` and `apps/web/e2e/smoke.spec.ts` (navbar height check, Light/Dark/System reload FOUC test, 7-viewport overflow check across 320px–1920px).

---

## CI Repair, Migration 0004 Restore & Security Hardening
**Date**: 2026-12-12

> **Git history note**: On 2026-12-12 every commit was rewritten to author **Sajal Singh <as3199432@gmail.com>** and force-pushed. All hashes in this file use the rewritten IDs. Old → new: `18e0ea4→53abdce`, `c0f3740→3d844c6`, `2b52bda→5e253b8`, `e25dd93→581015f`, `7745cc2→37aa17e`, `9949ca2→191a867`, `3d12450→c202cd1`, `20a853b→7b97667`, `0d8b6b1→06d7896`, `94d5d75→724f280`, `311facc→99c4cbb`, `7f98739→0f1f1e0`, `b31db01→d8d3591`.

### Why GitHub Actions was failing (root causes)
| # | Failure | Root cause | Fix |
|---|---|---|---|
| 1 | Web job never started | `pnpm/action-setup@v4` got `version: 10` **and** root `packageManager: pnpm@10.0.0` → "Multiple versions of pnpm specified" | Removed `with: version`; `packageManager` is the single source of truth |
| 2 | `ModuleNotFoundError: No module named 'app'` / `'src'` | One `pytest` process from repo root; test dirs have no `__init__.py`, so service roots were never on `sys.path`. `services/mcp/src` and `services/a2a/src` are **both** top-level `src` packages and collide if put on one path | Matrix job per service, `working-directory: services/<svc>`, `python -m pytest`; `pythonpath = ["."]` in each service's `pyproject.toml` |
| 3 | `eslint .` crashed (hidden until #1 fixed) | pnpm 10 no longer hoists ESLint plugins; `eslint-config-next` (via FlatCompat) cannot resolve `eslint-plugin-react-hooks` from `apps/web` | Root `.npmrc` with `public-hoist-pattern[]=*eslint*` and `@next/eslint-plugin-next` |
| 4 | a2a import error (hidden while all services shared one venv) | `a2a-sdk` HTTP server needs the `[http-server]` extra (`starlette`, `sse-starlette`); genai deps had masked it. The a2a Docker image would also crash at startup | `a2a-sdk[http-server]>=1.0.0` |
| 5 | Migration 0004 + schema fields missing | Commit `99c4cbb` (old `311facc`, message "feat: add database schema…") was an exact revert of `724f280` 6 minutes later | Restored via `git revert --no-commit 311facc` (same filename; SQL is fully `IF NOT EXISTS`, safe on fresh and already-migrated DBs) |

### Files added / modified
- **CI**: `.github/workflows/ci.yml` — jobs `web-ci` (typecheck, lint, vitest, build), **new** `db-integration` (pgvector service → `db:migrate` ×2 for idempotence → `db:seed` → `pnpm test` with `RUN_DB_INTEGRATION=1`), `python-ci` matrix `[genai, mcp, a2a]` (ruff + pytest, per-service venv). Actions bumped to Node-24 releases (`checkout@v5`, `setup-node@v5`, `setup-python@v6`). `.npmrc` added.
- **Python test config**: `services/{genai,mcp,a2a}/pyproject.toml` (`pythonpath = ["."]`, ruff config), `services/genai/tests/conftest.py` (sets a non-placeholder `INTERNAL_SERVICE_TOKEN` before `app` import), `services/a2a/requirements.txt`.
- **Database**: `apps/web/src/db/migrations/0004_source_monitoring_provenance.sql`, `schema.ts`, `__tests__/schema.test.ts` restored; `drizzle.config.ts` `out` → `./drizzle-generated` (gitignored scratch); `seed.ts` refuses the documented dev password when `NODE_ENV=production`.
- **New live-DB tests** (skip unless `RUN_DB_INTEGRATION=1` + `DATABASE_URL`):
  - `apps/web/src/db/__tests__/live-schema.integration.test.ts` — every Drizzle table/column/nullability and enum matches the migrated DB; `_atlas_migrations` contains 0004 exactly once; seed produced tools, provenance rows, and no NULL `origin_kind`.
  - `apps/web/src/db/__tests__/hardening.integration.test.ts` — comment-report threshold/dedupe, OAuth linking rules, deactivated user loses session, review-queue decide-once + slug-collision refusal, last-admin guard.
- **GenAI security**: `app/config.py` (no default internal token), `app/security/guardrails.py` (`is_internal_token_configured`, fail-closed `verify_internal_service_token`, `ssrf_guarded_client`), `app/main.py` (`/v1/assistant/query` now requires internal token + server-computed `rate_limit_key`; cached Redis client wired into rate limiter/semantic cache; no raw DB error text), `app/graphs/assistant_graph.py` (threads `redis_client`), `app/sources/{pipeline,connectors}.py` (SSRF-guarded default clients validate every redirect hop). Tests: `tests/test_guardrails.py`, `test_rag_and_cost.py`, `test_discovery_and_evals.py`, `test_sources.py`.
- **Web security / integrity** (`apps/web/src`):
  - `lib/internal-service.ts` (no token fallback; GenAI fetch timeouts), `lib/client-ip.ts` (never trusts left-most `X-Forwarded-For`), `lib/api-errors.ts` (`ApiError`, `errorResponse`: logs server-side, maps PG `23505→409`, `23503/23502/23514/22P02→400`, connection errors→503, else generic 500) — applied to all 16 API routes that previously returned `err.message`.
  - `auth.ts` + `lib/auth-users.ts` — JWT claims (roles/permissions/username/isActive) re-read from DB every 60 s; deleted/deactivated users get `null` token; `maxAge` 7 days; OAuth sign-ins upsert a `users` row (+ `accounts`, `member` role); unverified provider email never links to an existing account (GitHub is treated as unverified).
  - `lib/rate-limit.ts` (Redis fixed window, in-memory fallback) used by credentials sign-in (20/15 min per IP, 10/15 min per account) and `/api/auth/register` (5/h per IP). `lib/password.ts` adds non-blocking `hashPasswordAsync`/`verifyPasswordAsync`.
  - `app/api/admin/review-queue/route.ts` — atomic `UPDATE … WHERE status='pending' RETURNING` claim inside one transaction; 409 when already decided; refuses slug collisions (previously upserted and re-published existing/archived tools); 409 when no categories; GenAI resume only after commit, claim released on failure (502); approved submissions get `origin_kind='user_submitted'`.
  - `lib/comment-reports.ts` (used by `POST /api/reports` and `PATCH /api/comments`) — advisory-locked, one report per reporter per comment, comment hidden (`flagged`) only after `REPORTS_TO_AUTO_FLAG = 3` distinct reporters.
  - `app/api/comments/route.ts` — `targetType` must match the supplied id; `parentId` must be on the same target.
  - `app/api/reviews/route.ts` — one review per user per tool (resubmission edits; 200 `updated: true`); UI message in `components/catalog/ToolDetailInteractions.tsx`.
  - `app/api/admin/users/route.ts` — cannot demote the last admin (409).
  - `app/api/webhooks/sanity/route.ts` + `lib/sanity-signature.ts` — real Sanity format `t=<ms>,v1=<base64url HMAC-SHA256("t.body")>` (verified against `@sanity/webhook@4.0.4` source), 5-minute replay window, malformed JSON → 400. The old hex-of-body format (which rejected every genuine delivery) is now explicitly rejected by tests.
  - `lib/catalog.ts` / `lib/videos.ts` / `app/api/search/route.ts` — SQL `LIMIT/OFFSET` + count query, surface filter as SQL `EXISTS`, `escapeLikePattern`, `MAX_SEARCH_QUERY_LENGTH = 200`, O(1) hydration maps; `/api/search` asks for 60 rows.
  - Unit tests: `lib/__tests__/hardening.test.ts`; `app/api/__tests__/security-and-api.test.ts` (Sanity tests now sign with the real format).
- **Infra**: `docker-compose.yml` binds GenAI to `127.0.0.1:8000`.

### Verification (actual results)
- GitHub Actions run on `d8d3591`: web, db-integration, genai, mcp green; a2a failed (root cause #4, fixed afterwards — re-check the next run).
- Local: `tsc` ✓, `eslint .` ✓ (0 problems), `next build` ✓, vitest **25 passed / 8 skipped** without DB and **33/33** with `RUN_DB_INTEGRATION=1` against a fresh `pgvector/pgvector:pg17` (run twice — cleanup is idempotent); migrate ×2 + seed ✓ (646 tools); pytest genai **31**, mcp **1**, a2a **1** (a2a/mcp also in clean isolated venvs); `ruff check` ✓ on all three.

### Agent handoff — rules for working in this repo
1. **Never commit or push unless the user asks.** All commits must show **Sajal Singh <as3199432@gmail.com>** (global git config). Do not set a repo-local `user.name`/`user.email`. The user commits work-in-progress frequently from their IDE, so check `git log` before `git checkout -- <file>` (it restores the *latest commit*, which may already contain your change).
2. **Python tests**: always run per service from its own directory: `cd services/<svc> && python -m pytest`. Never combine `mcp` and `a2a` in one process (`src` package collision). Each service must declare its own runtime deps (CI uses isolated venvs).
3. **Migrations** are hand-written, numbered, idempotent SQL in `apps/web/src/db/migrations/` applied by `src/db/migrate.ts` (ledger table `_atlas_migrations`, keyed by filename). Never rename/delete an applied migration; add `000N_*.sql` and update `schema.ts` in the same change. `drizzle-kit generate` output (`apps/web/drizzle-generated/`) is reference only. The live drift test will fail CI if `schema.ts` and SQL disagree.
4. **Local DB verification** without touching real data: `docker run -d --rm --name atlas-test-pg -e POSTGRES_USER=claude_atlas -e POSTGRES_PASSWORD=testpassword -e POSTGRES_DB=claude_atlas -p 55432:5432 pgvector/pgvector:pg17`, then in `apps/web` with `DATABASE_URL=postgresql://claude_atlas:testpassword@localhost:55432/claude_atlas`: `pnpm db:migrate && pnpm db:migrate && pnpm db:seed && RUN_DB_INTEGRATION=1 pnpm test`. (Port 5432 on the dev machine is an unrelated local Postgres with different credentials.)
5. **Internal service auth**: `INTERNAL_SERVICE_TOKEN` must be set identically for web and GenAI, ≥16 chars and not a placeholder, or every internal GenAI endpoint (including the assistant) returns 401 by design. Tests set it in `services/genai/tests/conftest.py`.
6. **API routes**: return errors via `errorResponse(err, "<route>")`; throw `ApiError(status, safeMessage)` for expected failures. Outbound GenAI calls use `internalServiceToken()` and `AbortSignal.timeout(GENAI_TIMEOUT_MS.*)`. Outbound fetches of user-influenced URLs in Python must use `ssrf_guarded_client`.
7. **Do not "fix" CI by deleting tests or features.** Provenance (`tool_source_provenance`, `origin_kind`, `license_spdx`) and source-monitoring counters are required capabilities.
8. Open items are tracked in `KNOWN_LIMITATIONS.md` → "Deferred Hardening".

---

## Real Data Acquisition, Strict Fake-Data Removal & Complete Population
**Date**: 2026-12-12

### Files Added / Modified
- **Expanded Connectors, Validation & Real YouTube Harvester (`57f68c0`)**:
  - `services/genai/app/sources/connectors.py` — Added `fetch_github_org_repos`, expanded pagination across `claudemarket.ai`, `smithery.ai`, `docs.anthropic.com`, `code.claude.com`, `claude-marketplace.com`, extracted real SPDX licenses (`license_spdx`) & GitHub star/use-count popularity (defaulting unmeasured items to `0`), added `origin_kind` & `api_quota_note`.
  - `services/genai/app/sources/pipeline.py` — Added `validate_candidates()` and persistence of `0004` monitoring/provenance columns (`origin_kind`, `license_spdx`, `validated_count`, `rejected_count`, `api_quota_note`).
  - `services/genai/app/youtube/harvester.py` — Harvests official Atom RSS feeds + YouTube oEmbed (`verifiedCount=47`, `unavailableCount=0` across 4 channels) without fabricating durations.
  - `apps/web/src/db/data/{verified_ecosystem_catalog,verified_videos_catalog}.json` — **1,249** deduplicated verified resources (**194** duplicates merged) across 13 sources + **47** verified real YouTube videos.
- **Fake Data & Fake Stats Removal (`f296236`)**:
  - `apps/web/src/lib/catalog.ts` — Deleted synthetic `REFERENCE_TOOLS`, removed fabricated `averageRating`/`ratingCount`/`bookmarkCount`, exposed `originKind`, `licenseSpdx`, and `CatalogSource` monitoring metrics.
  - `apps/web/src/components/catalog/ToolCard.tsx`, `apps/web/src/app/discover/{page,[slug]/page,compare/page}.tsx` — Honest `"No reviews yet"` empty state when `ratingCount === 0`, SPDX & origin badges, full filter pills (`sdk`, `repository`, `framework`, `template`).
  - `apps/web/src/lib/videos.ts` — Hydrated all 4 channels & 47 real verified videos dynamically from `verified_videos_catalog.json` and pointed learning paths/playlists at real harvested slugs.
  - `apps/web/src/app/community/{page,[username]/page}.tsx` — Removed fictional offline contributor profiles (`elena_admin`, `marcus_mod`, `priya_builds`); renders honest empty state / `404` when unpopulated.
  - `apps/web/src/db/seed.ts` — Guarded dev fixtures behind `SEED_DEV_FIXTURES === "true" && NODE_ENV !== "production"`, seeded 1,249 real resources & 47 verified videos.
- **Scheduled Refresh, Link/Staleness Detection, RAG Ingestion & Admin UI (`bb37e43`)**:
  - `services/genai/app/sources/scheduler.py` — Added `is_source_due`, resilient `run_scheduled_source_refresh`, and `detect_broken_and_stale_resources`.
  - `services/genai/app/workers/runner.py` & `services/genai/app/main.py` — Added `source_sync`, `verify_links`, `scheduled_refresh` idempotent Redis jobs + `POST /v1/sources/refresh-all`.
  - `services/genai/app/rag/ingestion.py` — Added `format_resource_rag_document` & `ingest_verified_catalog_to_rag`.
  - `apps/web/src/app/api/admin/sources/route.ts`, `apps/web/src/app/admin/page.tsx`, `apps/web/src/components/admin/AdminConsoleClient.tsx` — Added Data-Quality & Source Monitoring snapshot cards, full pipeline health columns, and `Run Scheduled Refresh` control.
  - `services/genai/tests/test_scheduler_and_rag_catalog.py` & `apps/web/e2e/smoke.spec.ts` — Unit & E2E verification updated for real harvested slugs and 1,249 catalog size.

---

## Product Experience, Ecosystem Expansion & Discovery Redesign
**Date**: 2026-12-12

### Files Added / Modified
- **Expanded Catalog Harvest (`daf84e0`)**:
  - `services/genai/app/sources/connectors.py` & `services/genai/scripts/harvest_verified_catalog.py` — Added `fetch_anthropic_cookbooks` (`anthropics/claude-cookbooks`), expanded English Claude Code Docs to `227/227` (`complete`), Anthropic Platform docs to `400`, Smithery MCP to `400`, bringing `verified_ecosystem_catalog.json` to **1,764** unique verified resources (**416** duplicates merged, `0` rejected, `165` SPDX-licensed) across **14 sources**.
- **Universal Video Recommendations & Reusable Learning/Builder Components (`daf84e0`)**:
  - `apps/web/src/lib/videos.ts` & `apps/web/src/components/videos/RelatedVideosSection.tsx` — Topic/keyword video matching and universal inline/embed + bookmark-capable YouTube card grid.
  - `apps/web/src/components/interactive/{WorkflowVisualizer,KnowledgeQuiz,BuilderPlayground}.tsx` & `apps/web/src/app/build/page.tsx` — Clickable workflow stage explorer, instant-feedback educational knowledge quizzes, MCP Config Generator (`.mcp.json`), `SKILL.md` Structure Explorer, and Messages API + Token/Cost Estimator utilities.
- **Claude Product Pages & Official Resource Hub (`daf84e0`)**:
  - `apps/web/src/lib/products.ts` & `apps/web/src/app/products/{page,[slug]/page}.tsx` — Dedicated pages for 16 Claude products/primitives (`Claude`, `Claude Cowork`, `Claude Code`, `Claude Code Review`, `Claude Platform & API`, `Claude Console`, `Claude Managed Agents`, `Claude Agent SDK`, `Claude Plugins`, `Agent Skills`, `MCP`, `Subagents`, `Hooks`, `Connectors`, `Claude Academy`, `Claude Cookbook & Developer Blog`) plus 8 official external resource destinations.
- **Interactive Creative Studio (`c04f37f`)**:
  - `apps/web/src/lib/creative-studio.ts`, `apps/web/src/components/creative/CreativeDiagram.tsx`, `apps/web/src/app/creative-studio/{page,[slug]/page}.tsx`, & `apps/web/public/images/creative/*.jpg` — All **13 clickable creative categories** with interactive stage explorers, vector flow diagrams, explicitly labeled generated visual demonstrations, skills/tools/docs queries, copy-ready prompts, exercises, capstone projects, troubleshooting, and `<RelatedVideosSection>`.
- **Homepage Hero & Module Redesign (`0d36d9c`)**:
  - `apps/web/src/app/page.tsx`, `SiteHeaderClient.tsx`, `development/page.tsx`, `automation/page.tsx`, `mastery/page.tsx`, `learn/{page,[slug]/page}.tsx`, & `e2e/smoke.spec.ts` — Clean search-first editorial hero with topic suggestions & 12 data-backed sections, clickable cards across `/development`, `/automation`, and `/mastery`, fixed `/automation` real connector/n8n/agent listings, added quizzes + videos to `/learn/[slug]`, and updated Playwright E2E coverage.

---

## CI `db-integration` Fix — `SEED_DEV_FIXTURES` & Hardening Test Diagnostic
**Date**: 2026-12-12

- **Root Cause**: `apps/web/src/db/__tests__/hardening.integration.test.ts` expects the seeded demo administrator (`admin@claudeatlas.local`), which `apps/web/src/db/seed.ts` only creates when `SEED_DEV_FIXTURES === "true"` and `NODE_ENV !== "production"`. The `db-integration` job in `.github/workflows/ci.yml` set `SEED_USER_PASSWORD` but omitted `SEED_DEV_FIXTURES: "true"`, causing `admin` to be `undefined` and throwing `TypeError: Cannot read properties of undefined (reading 'id')`.
- **Fix**:
  - Added `SEED_DEV_FIXTURES: "true"` to the `db-integration` job `env:` in `.github/workflows/ci.yml` while preserving the `NODE_ENV !== "production"` safeguard in `seed.ts`.
  - Updated `apps/web/src/db/__tests__/hardening.integration.test.ts` to throw a clear diagnostic `Error` if `admin@claudeatlas.local` is missing instead of an unexplained `TypeError`.
- **Verification**:
  - `pnpm --filter @claude-atlas/web typecheck` passed (0 errors).
  - `pnpm --filter @claude-atlas/web test` passed `25` unit tests (`4` files); the `8` live DB integration tests were skipped locally because host PostgreSQL on port `5432` rejected `claude_atlas` password auth and Docker Desktop is not running.

---

## Real Data Acquisition, Strict Fake-Data Removal & Complete Population
**Date**: 2026-12-12

### Files Added / Modified
- **Expanded Connectors, Validation & Real YouTube Harvester (`57f68c0`)**:
  - `services/genai/app/sources/connectors.py` — Added `fetch_github_org_repos`, expanded pagination across `claudemarket.ai`, `smithery.ai`, `docs.anthropic.com`, `code.claude.com`, `claude-marketplace.com`, extracted real SPDX licenses (`license_spdx`) & GitHub star/use-count popularity (defaulting unmeasured items to `0`), added `origin_kind` & `api_quota_note`.
  - `services/genai/app/sources/pipeline.py` — Added `validate_candidates()` and persistence of `0004` monitoring/provenance columns (`origin_kind`, `license_spdx`, `validated_count`, `rejected_count`, `api_quota_note`).
  - `services/genai/app/youtube/harvester.py` — Harvests official Atom RSS feeds + YouTube oEmbed (`verifiedCount=47`, `unavailableCount=0` across 4 channels) without fabricating durations.
  - `apps/web/src/db/data/{verified_ecosystem_catalog,verified_videos_catalog}.json` — **1,249** deduplicated verified resources (**194** duplicates merged) across 13 sources + **47** verified real YouTube videos.
- **Fake Data & Fake Stats Removal (`f296236`)**:
  - `apps/web/src/lib/catalog.ts` — Deleted synthetic `REFERENCE_TOOLS`, removed fabricated `averageRating`/`ratingCount`/`bookmarkCount`, exposed `originKind`, `licenseSpdx`, and `CatalogSource` monitoring metrics.
  - `apps/web/src/components/catalog/ToolCard.tsx`, `apps/web/src/app/discover/{page,[slug]/page,compare/page}.tsx` — Honest `"No reviews yet"` empty state when `ratingCount === 0`, SPDX & origin badges, full filter pills (`sdk`, `repository`, `framework`, `template`).
  - `apps/web/src/lib/videos.ts` — Hydrated all 4 channels & 47 real verified videos dynamically from `verified_videos_catalog.json` and pointed learning paths/playlists at real harvested slugs.
  - `apps/web/src/app/community/{page,[username]/page}.tsx` — Removed fictional offline contributor profiles (`elena_admin`, `marcus_mod`, `priya_builds`); renders honest empty state / `404` when unpopulated.
  - `apps/web/src/db/seed.ts` — Guarded dev fixtures behind `SEED_DEV_FIXTURES === "true" && NODE_ENV !== "production"`, seeded 1,249 real resources & 47 verified videos.
- **Scheduled Refresh, Link/Staleness Detection, RAG Ingestion & Admin UI (`bb37e43`)**:
  - `services/genai/app/sources/scheduler.py` — Added `is_source_due`, resilient `run_scheduled_source_refresh`, and `detect_broken_and_stale_resources`.
  - `services/genai/app/workers/runner.py` & `services/genai/app/main.py` — Added `source_sync`, `verify_links`, `scheduled_refresh` idempotent Redis jobs + `POST /v1/sources/refresh-all`.
  - `services/genai/app/rag/ingestion.py` — Added `format_resource_rag_document` & `ingest_verified_catalog_to_rag`.
  - `apps/web/src/app/api/admin/sources/route.ts`, `apps/web/src/app/admin/page.tsx`, `apps/web/src/components/admin/AdminConsoleClient.tsx` — Added Data-Quality & Source Monitoring snapshot cards, full pipeline health columns, and `Run Scheduled Refresh` control.
  - `services/genai/tests/test_scheduler_and_rag_catalog.py` & `apps/web/e2e/smoke.spec.ts` — Unit & E2E verification updated for real harvested slugs and 1,249 catalog size.

---

## Product Experience, Ecosystem Expansion & Discovery Redesign
**Date**: 2026-12-12

### Files Added / Modified
- **Expanded Catalog Harvest (`daf84e0`)**:
  - `services/genai/app/sources/connectors.py` & `services/genai/scripts/harvest_verified_catalog.py` — Added `fetch_anthropic_cookbooks` (`anthropics/claude-cookbooks`), expanded English Claude Code Docs to `227/227` (`complete`), Anthropic Platform docs to `400`, Smithery MCP to `400`, bringing `verified_ecosystem_catalog.json` to **1,764** unique verified resources (**416** duplicates merged, `0` rejected, `165` SPDX-licensed) across **14 sources**.
- **Universal Video Recommendations & Reusable Learning/Builder Components (`daf84e0`)**:
  - `apps/web/src/lib/videos.ts` & `apps/web/src/components/videos/RelatedVideosSection.tsx` — Topic/keyword video matching and universal inline/embed + bookmark-capable YouTube card grid.
  - `apps/web/src/components/interactive/{WorkflowVisualizer,KnowledgeQuiz,BuilderPlayground}.tsx` & `apps/web/src/app/build/page.tsx` — Clickable workflow stage explorer, instant-feedback educational knowledge quizzes, MCP Config Generator (`.mcp.json`), `SKILL.md` Structure Explorer, and Messages API + Token/Cost Estimator utilities.
- **Claude Product Pages & Official Resource Hub (`daf84e0`)**:
  - `apps/web/src/lib/products.ts` & `apps/web/src/app/products/{page,[slug]/page}.tsx` — Dedicated pages for 16 Claude products/primitives (`Claude`, `Claude Cowork`, `Claude Code`, `Claude Code Review`, `Claude Platform & API`, `Claude Console`, `Claude Managed Agents`, `Claude Agent SDK`, `Claude Plugins`, `Agent Skills`, `MCP`, `Subagents`, `Hooks`, `Connectors`, `Claude Academy`, `Claude Cookbook & Developer Blog`) plus 8 official external resource destinations.
- **Interactive Creative Studio (`c04f37f`)**:
  - `apps/web/src/lib/creative-studio.ts`, `apps/web/src/components/creative/CreativeDiagram.tsx`, `apps/web/src/app/creative-studio/{page,[slug]/page}.tsx`, & `apps/web/public/images/creative/*.jpg` — All **13 clickable creative categories** with interactive stage explorers, vector flow diagrams, explicitly labeled generated visual demonstrations, skills/tools/docs queries, copy-ready prompts, exercises, capstone projects, troubleshooting, and `<RelatedVideosSection>`.
- **Homepage Hero & Module Redesign (`0d36d9c`)**:
  - `apps/web/src/app/page.tsx`, `SiteHeaderClient.tsx`, `development/page.tsx`, `automation/page.tsx`, `mastery/page.tsx`, `learn/{page,[slug]/page}.tsx`, & `e2e/smoke.spec.ts` — Clean search-first editorial hero with topic suggestions & 12 data-backed sections, clickable cards across `/development`, `/automation`, and `/mastery`, fixed `/automation` real connector/n8n/agent listings, added quizzes + videos to `/learn/[slug]`, and updated Playwright E2E coverage.

---

## Marketplace UI/UX Redesign & 4-Destination Navigation Simplification
**Date**: 2026-12-12

### Files Added / Modified
- **Stage 1 — Near-Black Design Tokens & Primitives (`51829d5`)**:
  - `apps/web/src/app/globals.css` — Recalibrated `.dark` near-black hierarchy (`#111111` canvas, `#171717` surface, `#1d1d1d` secondary, `#242424` elevated, `#2a2a2a` hover, `#303030`/`#414141` borders, `#f5f5f2`/`#b5b3ad`/`#94918a` ink, `#d97757` terracotta) + added `bg-surface-secondary` & `bg-surface-hover` Tailwind v4 tokens in `:root` & `@theme inline`.
  - `apps/web/src/components/ui/primitives.tsx` — Updated `Skeleton` / exported `LoadingSkeleton`.
- **Stage 2 — 4-Destination Minimal Navbar & Contextual Subnavigation (`3b28c36`)**:
  - `apps/web/src/components/layout/{navigation-config,NavigationDrawer,SectionNav,SiteHeaderClient}.tsx` — Consolidated 6 overlapping dropdown triggers into 4 direct single-line `<Link>` hubs (`Discover`, `Learn`, `Build`, `Community`), pointing navbar Search to `/discover`, isolating contextual mobile accordions to `<md` `NavigationDrawer`, and rendering `SectionNav` across `/learn`, `/videos*`, `/mastery`, `/development`, `/build`, `/automation`, `/creative-studio`, `/community`, and `/marketplace`.
- **Stage 3 — 3-Zone Marketplace Discover Catalogue (`3ac13ef`)**:
  - `apps/web/src/lib/catalog.ts` — Added `getPublishedToolCountsByType()` returning genuine grouped PostgreSQL / catalog counts.
  - `apps/web/src/components/catalog/{tool-type-meta,discover-params,CatalogueLayout,CatalogueSidebar,CatalogueSearch,CatalogueResultsShell,ResourceCard,ToolCard}.tsx` & `apps/web/src/app/discover/{page,loading}.tsx` — Sticky collapsible category sidebar + mobile drawer, debounced live search w/ clear button & `/` shortcut, active filter chips, Grid/List toggle, pagination, and optional `2xl:` context rail.
- **Stage 4 — Resource Detail `InstallationPanel` & Global Search Alignment (`a5ca24c`)**:
  - `apps/web/src/components/catalog/{ResourceDetailHeader,InstallationPanel,ResourceMetadata}.tsx` & `apps/web/src/app/discover/[slug]/page.tsx` — Type-adaptive setup/CTA rail with copyable CLI & `.mcp.json` snippets, prominent `Start Learning` CTAs for courses/docs, `Permissions & Security`, surface compatibility, provenance metadata, and related `<RelatedVideosSection>`.
  - `apps/web/src/app/page.tsx` — Unified homepage hero search form target to `/discover`.
- **Stage 5 — Multi-Viewport E2E, Responsive Overflow Fixes, DB Backoff Fix & Documentation (`4ce00e0`)**:
  - `apps/web/src/components/catalog/ResourceCard.tsx`, `apps/web/src/app/videos/page.tsx`, `apps/web/src/app/creative-studio/[slug]/page.tsx`, & `apps/web/src/components/creative/CreativeDiagram.tsx` — Added `min-w-0` on CSS Grid item wrappers so long repository/source names, video titles, and `<CodeBlock>` prompt blocks never cause horizontal overflow down to `320px` mobile.
  - `apps/web/src/db/index.ts` — Disabled `postgres.js` exponential reconnect `backoff: false` so offline fallback paths trigger immediately (`~43ms`) instead of queuing multi-second pool retries.
  - `apps/web/e2e/smoke.spec.ts` & `apps/web/playwright.config.ts` — Verified 4 direct navbar destinations, near-black dark mode `rgb(17, 17, 17)`, `/discover` 3-zone filtering/search/view-switch, `/discover/[slug]` `InstallationPanel`, mobile drawer accordions, and zero horizontal overflow/console errors across all 8 viewports (`320px`, `375px`, `390px`, `768px`, `1024px`, `1366px`, `1440px`, `1920px`).

---

## Premium Navbar Interactions & Accessibility Pass
**Date**: 2026-12-12
- `apps/web/src/components/layout/SiteHeaderClient.tsx` — Added `LayoutGroup` shared `layoutId` active underline & background pill across `Discover`, `Learn`, `Build`, and `Community` (nested routes included), restrained hover/press CSS transitions (`150ms`), passive scroll listener (`data-scrolled` toggling `h-14` → `h-12` + border/shadow), interactive expanding `#navbar-search-input` w/ `Ctrl/Cmd+K`, clear button, `Escape`/outside-click close, and responsive single-DOM-input placement (`lg:` inline, `<lg` header slide-down) routing directly into `/discover`.
- `apps/web/src/components/layout/NavigationDrawer.tsx` — Added `AnimatePresence` + `useReducedMotion` drawer & subsection accordion transitions, active indicator dots, auto-close on navigation, and mobile search integration.
- `apps/web/src/components/theme/ThemeProvider.tsx` — Refined hover, focus, and active press micro-interactions on `ThemeSelector`.
- `apps/web/e2e/smoke.spec.ts` — Added comprehensive E2E tests covering nested active indicator states, `Ctrl+K` / click search expansion & submission, scroll compactness, mobile auto-close on navigation, and `prefers-reduced-motion: reduce`.


## Product Architecture & Experience Redesign (Phases 1–7)

- **Marketly Rebrand & Backward Compatibility**: Renamed user-facing `Discover` labels to `Marketly` across `navigation-config.ts`, `SiteFooter.tsx`, `/discover/*`, and added `/marketly`, `/marketly/compare`, and `/marketly/[slug]` aliases while preserving `/discover` URLs and APIs.
- **Unified Global Search**: Implemented `executeGlobalSearch()` (`apps/web/src/lib/global-search.ts`), `GET /api/search`, and `GlobalSearchCommand` (`Ctrl+K` / `Cmd+K` dialog, category tabs, arrow-key navigation, recent searches in `localStorage`) searching across Marketly tools, tutorials, learning paths, videos, playlists, creators, Build/Automation workflows, Creative Studio, and public community profiles/comments.
- **Learn Goal Search & Course Recommender**: Added `CourseRecommendationState` LangGraph (`services/genai/app/graphs/course_graph.py`, `POST /v1/learn/recommend`) and deterministic catalog recommender (`apps/web/src/lib/course-recommender.ts`, `POST /api/learn/recommend`, `LearnSearchClient.tsx`) returning best match, prerequisites, recommended learning path, alternative courses, and companion videos/docs without fabricating unindexed courses.
- **Redesigned Build Hub & Discipline Studios**: Rebuilt `/build` around 10 ordered Build disciplines (`BUILD_DISCIPLINES` in `apps/web/src/lib/build-disciplines.ts`) with **Creative Studio** featured at #2, moved `BuilderPlayground` to `/build/utilities`, and implemented `/build/[slug]` for each discipline with interactive `WorkflowVisualizer` stages enriched live via `enrichStagesWithMarketly()`.
- **Claude Code Studio & "New to Claude?" Onboarding**: Built `/build/claude-code` (`ClaudeCodeCoursesClient` with 3 structured courses + 3 x 10-stage practical workflows) and `NewToClaudeOnboarding` + `/api/onboarding` (persisting goal, experience level, and completed steps in `systemSettings` for signed-in users and `localStorage` for visitors).
- **Creative Studio & Automation Studio**: Added 10-stage `ai-video-generation` and enriched `3d-modelling-and-animation` (Blender MCP) in `creative-studio.ts`; wired `BuildTopologyLazy` and `enrichStagesWithMarketly` into `/creative-studio` and `/creative-studio/[slug]`; created `/build/automation` covering 11 `AUTOMATION_DISCIPLINES` and the 9-stage `"Automate customer support using Claude and n8n"` workflow.
