# LEARNING_PROGRESS.md

Tracks the project owner's technical progression through building **Claude Atlas**.

## Current Status
All original 7 stages AND the **YouTube Research & Video Learning Hub Extension** (5 phases) are implemented and verified locally. The project has since moved into live deployment: the Next.js web app and FastAPI GenAI service are deployed separately on Render, with Neon PostgreSQL, Upstash Redis, OpenRouter chat, and Gemini embeddings. Deployment state, known blockers, and end-to-end verification gaps are tracked in `docs/DEPLOYMENT_STATUS.md` and `KNOWN_LIMITATIONS.md`. Do not assume that a healthy service endpoint proves live model inference works.

## Completed Modules
- [x] **Stages 1–7 (Core Claude Atlas)**: Monorepo, 32-table PostgreSQL + `pgvector` schema, Sanity CMS, FastAPI GenAI/RAG/Guardrails/Cost/LangGraph HITL/Evals, Read-Only MCP server, Standalone A2A Agent, Editorial Next.js App Router UI, Auth.js v5 + RBAC, Marketplace, Community, Dashboard, Admin Console, and E2E tests.
- [x] **YouTube Extension Phase 1**: 16 normalized PostgreSQL tables (`0002_youtube_learning_hub.sql`), Drizzle schema, and verified seed dataset (4 channels, 5 categories, 12 topics, 12 verified YouTube videos, 3 playlists, 2 multi-format learning paths).
- [x] **YouTube Extension Phase 2**: `YouTubeProvider` abstraction (`YouTubeDataAPIProvider` + `PublicYouTubeProvider`), Redis search caching, duplicate detection, availability rechecks, RAG video indexing (`metadata_only` vs `transcript` provenance), and grounded assistant video recommendations.
- [x] **YouTube Extension Phase 3**: **Video Learning** navigation hub (`/videos`, `/videos/[slug]`, `/videos/topics`, `/videos/topics/[slug]`, `/videos/learning-paths`, `/videos/creators`, `/videos/playlists`, `/videos/search`) + unified `/api/search` + official privacy-enhanced YouTube embed player with graceful unavailable/embed-disabled fallbacks.
- [x] **YouTube Extension Phase 4**: User video bookmarks & watch progress APIs, Admin video discovery/approval/recheck/archive governance, and read-only MCP `search_videos` & `get_video_details` tools.
- [x] **YouTube Extension Phase 5**: Full verification suite (`tsc`, `eslint`, `vitest`, `next build`, `playwright`, `ruff`, `pytest`) and mentor documentation.

- [x] **Complete External Resource Integration**:
  - Normalized DB extension (`0003_external_ecosystem_catalogue.sql`): extended `tool_type` enum (12 types), `sources` coverage telemetry (`access_status`, `discovered_count`, `imported_count`, `total_available_estimate`, `inaccessible_sections`, `discovery_frequency`, `is_enabled`), `tools` metadata (`is_official`, `difficulty`, `prerequisites`, `permissions_notes`, `examples`, `popularity_score`, `availability_status`, GIN `search_vector`), plus `tool_source_provenance` & `source_discovery_logs`.
  - Permitted live harvest (`services/genai/app/sources/{connectors,pipeline}.py` & `scripts/harvest_verified_catalog.py`): 639 unique deduplicated verified resources (50 cross-source duplicates merged, official preferred) across 11 official & community sources respecting `robots.txt`.
  - Upgraded `/discover` (645 total items w/ Official/Community, Difficulty, Sort, Pagination), `/discover/[slug]` (provenance, prerequisites, security notes, examples, related tutorials/videos/tools), `/learn` (30 official Claude Academy course metadata entries + links), `/api/search` + `/videos/search`, and `/admin` External Source Coverage & Governance controls (`/api/admin/sources`).
- [x] **Complete UI/UX, Navigation & Dark Mode Redesign**:
  - Single-line accessible 6-group desktop navigation (`Explore`, `Learn`, `Discover`, `Build`, `Videos`, `Community`) w/ keyboard-accessible dropdowns (`aria-expanded`, `Escape` / `ArrowDown` / outside-click close), compact search, `ThemeSelector` (`Light` / `Dark` / `System`), and expandable mobile/tablet drawer (`min-h-11` targets).
  - Centralized WCAG 2.2 AA design system tokens in `globals.css` (`@custom-variant dark`, `@theme inline`, `prefers-reduced-motion: reduce`), zero-FOUC inline `<head>` theme init script in `layout.tsx`, `ThemeProvider` + `/api/preferences` account persistence.
  - Standardized UI components (`Button`, `Card`, `Badge`, `Input`, `Textarea`, `Select`, `AlertBanner`, `Breadcrumbs`, `ProgressBar`, `EmptyState`, `Skeleton`, `CodeBlock`) and migrated all 25+ routes across Homepage, Directory, Academy, Learn Reader w/ TOC & `65ch` measure, Video Learning Hub, Community, Dashboard, and Admin Console.
- [x] **Real Data Acquisition, Strict Fake-Data Removal & Platform Population**:
  - Expanded permitted connectors (`fetch_github_org_repos` for `anthropics` & `modelcontextprotocol`, expanded pagination on `claudemarket.ai`, `smithery.ai`, `mcp.so`, `docs.anthropic.com`, `code.claude.com`, `claude-marketplace.com`, and live Atom RSS + YouTube oEmbed harvester `app/youtube/harvester.py`).
  - Harvested **1,249 unique verified real resources** across 13 sources (**194 cross-source duplicates merged**, **0 rejected**, `136` SPDX licenses, explicit `origin_kind` classification) plus **47 oEmbed-verified real YouTube videos across 4 channels** (`verified_videos_catalog.json`).
  - Removed all fictional fixtures (`REFERENCE_TOOLS`, `github.com/claude-atlas/*`, fake demo contributor fallbacks in `/community`, hardcoded `"12:00"` video durations, and synthetic `4.80`/`4.50` ratings), separating opt-in dev fixtures (`SEED_DEV_FIXTURES=true`) cleanly from production data.
  - Added idempotent scheduled refresh & broken/stale link verification (`services/genai/app/sources/scheduler.py`, `workers/runner.py`, `/v1/sources/refresh-all`), grounded catalog RAG ingestion helpers (`app/rag/ingestion.py`), and upgraded `/admin` Source Data-Quality Monitoring UI.
- [x] **Product Experience, Ecosystem Expansion & Discovery Redesign**:
  - Expanded live catalog to **1,764 unique verified resources** across 14 sources (adding `anthropics/claude-cookbooks` + full `227/227` English Claude Code docs + `400` Anthropic Platform docs; `416` duplicates merged).
  - Delivered interactive **Creative Studio** (`/creative-studio` + 13 clickable `/creative-studio/[slug]` disciplines with interactive stage pipelines, SVG diagrams, labeled generated demonstrations, copy-ready prompts, exercises, capstone projects & troubleshooting), **Claude Products Directory** (`/products` + 16 product guides + Official Resource Navigation), **Interactive Builder Utilities** (`/build`), **Universal `<RelatedVideosSection>`**, **Knowledge Quizzes** (`/learn/[slug]`), and search-first **Homepage Redesign** (`/`).
- [x] **Claude Marketplace-Inspired UI/UX & 4-Destination Navigation Redesign**:
  - Recalibrated near-black dark mode elevation tokens (`#111111` canvas, `#171717`/`#1D1D1D`/`#242424`/`#2A2A2A` surfaces, `#F5F5F2`/`#B5B3AD`/`#94918A` typography, `#D97757` terracotta accent).
  - Simplified primary navigation to 4 direct navigable hubs (`Discover`, `Learn`, `Build`, `Community`) backed by `SectionNav` across all secondary hubs and expandable mobile `NavigationDrawer` sections.
  - Built 3-zone Marketplace `/discover` experience (`CatalogueSidebar` collapsible + mobile drawer with real grouped counts, debounced `CatalogueSearch` w/ `/` shortcut & clear button, Grid/List toggle `ResourceCard`/`ResourceListRow`, `LoadingSkeleton`) and sticky copy-ready `InstallationPanel` + `ResourceDetailHeader` on `/discover/[slug]`.
  - Verified cleanly across 8 viewports (`320px–1920px`), `typecheck`, `eslint`, `vitest`, `next build`, and Playwright E2E.


## Milestone: Product Architecture & Experience Redesign

- Completed Marketly naming & `/marketly` aliases while keeping `/discover` backward-compatible.
- Completed Global Search overlay (`GlobalSearchCommand`) & Learn Goal Recommender (`course_graph.py` + `LearnSearchClient.tsx`).
- Completed 10-discipline `/build` hub, `/build/claude-code` (3 courses + 3 x 10-stage workflows), `/build/automation` (11 disciplines + 9-stage n8n flow), `/build/[slug]`, `/build/utilities`, `NewToClaudeOnboarding`, and Creative Studio `ai-video-generation` + Blender MCP stage enrichment.
- Verified with `tsc --noEmit`, `eslint .`, Vitest (`36 passed | 8 DB integration skipped`), GenAI `ruff` + `pytest` (`44 passed`), MCP `pytest` (`1 passed`), `next build`, and Playwright E2E (`9 passed`).
