# ARCHITECTURE_DECISIONS.md

Architectural Decision Records (ADRs) for **Claude Atlas**.

---

## ADR-001: Polyglot Monorepo (Next.js App Router + Python FastAPI)
- Keep Next.js App Router (`apps/web`) for UI, SSR, Auth.js, and relational BFF routes; isolate LLM orchestration, embeddings, RAG, and LangGraph state machines inside `services/genai`, plus standalone `services/mcp` and `services/a2a`.

## ADR-002: Split Source of Truth (PostgreSQL vs. Sanity CMS)
- Sanity CMS owns rich editorial articles/tutorials; PostgreSQL stores relational `tutorials_metadata` (`sanity_document_id`) and derived `document_chunks` for RAG.

## ADR-003: Distinct Internal LangGraph Orchestration vs. External A2A Protocol
- LangGraph handles internal stateful workflows (`DiscoveryState`); `services/a2a` exposes `AgentCard` and JSON-RPC `SendMessage` via official `a2a-sdk`.

## ADR-004: Provider Abstraction & Legal Embedding for YouTube Learning Hub
- **Context**: Development environments may have research/browsing tools or optional `YOUTUBE_API_KEY`, whereas deployed production servers must never rely on developer-session browsing or prohibited HTML scraping.
- **Decision**: Implement `YouTubeProvider` with `YouTubeDataAPIProvider` (official Data API v3 when `YOUTUBE_API_KEY` is present) and `PublicYouTubeProvider` (official YouTube oEmbed + official channel Atom RSS feeds + manual HTTPS URL intake when `YOUTUBE_API_KEY` is absent). Render videos strictly via the official `youtube-nocookie.com/embed/<id>` iframe with graceful fallbacks for `unavailable`, `private`, `deleted`, `age_restricted`, and `embed_disabled` states. Never download or rehost video binaries.
- **Trade-offs**: Without `YOUTUBE_API_KEY`, keyword search spans curated official Atom feeds rather than global YouTube search; however, manual HTTPS URL intake + oEmbed verification still works reliably with zero API key dependency.

## ADR-005: Metadata vs. Transcript Provenance in Video RAG
- **Context**: Many YouTube videos do not provide accessible, permitted transcripts.
- **Decision**: `ingest_video_to_rag` explicitly stamps `metadata.grounding_type` as `"transcript"` or `"metadata_only"`, and the RAG system prompt + UI badges strictly distinguish metadata-based recommendations from transcript-backed summaries so the assistant never pretends to have watched a video or fabricates timestamps.

## ADR-006: Robots-Compliant External Connectors & Honest Source Coverage Tracking
- **Context**: Aggregating resources across 11 heterogeneous external sites (`claude.com/marketplace`, `academy.claude.com`, `docs.anthropic.com`, `code.claude.com`, GitHub repos, `claudemarket.ai`, `claude-marketplace.com`, `mcp.so`, `smithery.ai`) encounters varying access models (public JSON APIs, `llms.txt`, sitemaps, `robots.txt` disallows, and pagination caps).
- **Decision**: Implement dedicated `robots.txt`-respecting connectors inside `services/genai/app/sources/connectors.py` backed by deterministic SSRF checks (`validate_safe_external_url`). Record per-source `access_status` (`complete` vs. `partial`), `discovered_count`, `imported_count`, `total_available_estimate`, and `inaccessible_sections` in `sources` and `source_discovery_logs`. Deduplicate cross-source listings by normalized `official_url` and `(tool_type, name)`, preserving official Anthropic/MCP entries over community duplicates while tracking attribution in `tool_source_provenance`.
- **Trade-offs**: Large community directories (`claudemarket.ai`, `smithery.ai`, `claude-marketplace.com`) are harvested deterministically up to safe bounded caps and explicitly labeled `partial` in `/admin` rather than crawling tens of thousands of pages aggressively or fabricating full-coverage numbers.

## ADR-007: CSS-Variable Tailwind v4 Design Tokens & Zero-FOUC Theme Engine
- **Context**: Hardcoded hex classes prevented dark mode consistency, and a client-only `useEffect` theme switcher causes a flash of light theme before React hydrates.
- **Decision**: Register semantic CSS custom properties (`:root` / `.dark`) via Tailwind CSS v4 `@custom-variant dark` and `@theme inline`, adjust WCAG 2.2 AA contrast ratios (light secondary ink `#635F59` = `5.63:1`, light solid accent `#B95032` = `4.93:1`, dark accent `#E58B6B` = `6.16:1+`), inject an inline synchronous `<script>` in `layout.tsx` `<head>` reading `localStorage["atlas-theme"]` + `matchMedia("(prefers-color-scheme: dark)")` prior to first paint, and sync signed-in preferences via `/api/preferences`.
- **Trade-offs**: Signed-in DB theme preference uses `system_settings` keyed by `user_preferences:<userId>`, avoiding a new table migration while remaining backwards-compatible when PostgreSQL is offline.

## ADR-008: 6-Group Dropdown Navigation Over Flat 10-Link Bar
- **Context**: A flat 10-item header wrapped two-word labels at laptop widths (`1024px–1280px`) and overflowed utility controls.
- **Decision**: Consolidate navigation into 6 concise single-word categories (`Explore`, `Learn`, `Discover`, `Build`, `Videos`, `Community`) with accessible dropdown submenus (`aria-expanded`, `aria-haspopup`, `Escape` / outside-click close), moving mobile/tablet sub-navigation into an expandable accordion drawer with `min-h-11` (`44px`) targets.

## ADR-009: Per-Service Python CI Isolation
- **Context**: `services/mcp` and `services/a2a` both ship a top-level `src` package (their Dockerfiles run `src.server`). Running all Python suites in one `pytest` process failed to import, and even with `PYTHONPATH` set, a2a imported mcp's `src.server`. A shared venv also hid a2a's missing `a2a-sdk[http-server]` extra.
- **Decision**: CI runs a matrix job per service with its own venv and `working-directory`; each service's `pyproject.toml` sets `pythonpath = ["."]`. The `src` package name is kept, because renaming would break the Docker entry points.
- **Trade-offs**: Three short jobs instead of one; each service must list all of its own runtime dependencies.

## ADR-010: Fail-Closed Internal Service Auth; Assistant Only via the Web Proxy
- **Context**: GenAI defaulted `INTERNAL_SERVICE_TOKEN` to a public string, the web proxies used the same fallback, and `/v1/assistant/query` (which spends LLM budget) needed no token and trusted a caller-supplied rate-limit key.
- **Decision**: No default token anywhere. GenAI rejects every internal request when the token is unset, shorter than 16 characters, or a known placeholder. The assistant endpoint requires the token and a `rate_limit_key` computed by the web proxy (`user:<id>` or `ip:<nearest-proxy IP>`). Redis-backed limits are used when available. Compose publishes GenAI on `127.0.0.1` only.
- **Trade-offs**: Misconfigured deployments fail loudly (401 plus a startup log error) instead of silently running insecurely.

## ADR-011: JWT Sessions with Periodic Claim Re-validation; OAuth Users Materialised in `users`
- **Context**: Roles and permissions were frozen into a 30-day JWT at sign-in, so demotions and deactivations never took effect. OAuth sign-ins had no `users` row, so every user-owned write failed its FK.
- **Decision**: Keep the JWT strategy (no DB session table load). Re-read `isActive`, username, roles and permissions every 60 s in the `jwt` callback, and return `null` to end the session of deleted or deactivated users. `maxAge` is 7 days. OAuth sign-ins resolve to a local `users.id` via `accounts`. A provider email links to an existing account only when the provider asserts it is verified (Google `email_verified`); GitHub is treated as unverified.
- **Trade-offs**: At most one extra indexed query per minute per active session. Role changes take up to 60 s to apply.

## ADR-012: Data-Integrity Fixes Without Destructive Migrations
- **Context**: Several defects (double moderation decisions, duplicate reviews, duplicate reports) would normally be fixed with unique constraints. Existing databases may already hold duplicates, and the project rule is not to modify production data.
- **Decision**: Enforce in application code inside transactions: atomic `UPDATE … WHERE status='pending' RETURNING` claims for the review queue, plus `pg_advisory_xact_lock` keyed per entity for reviews, comment reports and last-admin checks. External side effects (GenAI resume) run after commit and roll the claim back on failure.
- **Trade-offs**: Constraints would be stronger. A future migration should merge duplicates and then add unique indexes (tracked in `KNOWN_LIMITATIONS.md`).

## ADR-013: Hand-Written Idempotent SQL Migrations Are Authoritative
- **Context**: `drizzle.config.ts` pointed `drizzle-kit generate` at the hand-written migrations folder, which has no Drizzle journal, so a generated `0000_*.sql` would have been applied first by the custom runner and failed.
- **Decision**: `src/db/migrations/000N_*.sql` (all `IF NOT EXISTS`/`DO $$` guarded) plus `src/db/migrate.ts` (`_atlas_migrations` ledger) are the only way schema changes reach a database. `drizzle-kit` writes to `apps/web/drizzle-generated/` (gitignored) as a reference. `live-schema.integration.test.ts` enforces that `schema.ts` and the migrated database agree, in CI.
- **Trade-offs**: Migrations are written by hand, but drift is caught automatically.

## ADR-014: Strict Real-Data Population, Production Fixture Isolation & Scheduled Source Health Monitoring
- **Context**: Using synthetic sample tools (`github.com/claude-atlas/*`), hardcoded `"12:00"` video durations, fake demo contributors, or guessed ratings (`4.80`) on public pages violates factual integrity and misleads learners.
- **Decision**:
  1. Hydrate both fallback catalogs (`lib/catalog.ts`, `lib/videos.ts`) and `db/seed.ts` exclusively from live permitted harvests (`verified_ecosystem_catalog.json`: 1,249 resources across 13 sources; `verified_videos_catalog.json`: 47 oEmbed-verified YouTube videos).
  2. Guard development-only user/tool fixtures behind `SEED_DEV_FIXTURES === "true" && NODE_ENV !== "production"`.
  3. Display `"No reviews yet"` whenever `ratingCount === 0` and omit popularity numbers when upstream sources do not publish verifiable star/usage metrics.
  4. Persist `origin_kind`, `license_spdx`, `validated_count`, `rejected_count`, `broken_links_count`, `outdated_count`, `failed_count`, and `api_quota_note` (`0004`), refreshed idempotently by `app/sources/scheduler.py` without ever auto-publishing unapproved AI/external discoveries.
- **Trade-offs**: Newly seeded or empty modules display honest zero/empty states until genuine community activity or database ingestion runs, prioritizing truthfulness over cosmetic density.

## ADR-015: Reusable Product, Creative Studio & Client-Side Builder Architecture Without Bloat
- **Context**: Turning `/creative-studio`, `/development`, `/automation`, `/mastery`, `/products`, and `/build` into rich, interactive educational destinations needed clear architectural separation without adding heavy third-party diagramming bundles or misleading fake "run AI" mocks.
- **Decision**:
  1. Reuse native React/Tailwind + Lucide + `CodeBlock` to deliver interactive `WorkflowVisualizer`, `KnowledgeQuiz`, `BuilderPlayground`, and inline SVG architecture topologies with zero additional runtime dependencies.
  2. Explicitly label offline config/cost utilities (`Client-Side Utility Only — does not invoke live remote LLMs`) and Creative Studio visuals (`Generated visual demonstration`) so educational tools never masquerade as live execution or unverified external captures.
  3. Match real ecosystem tools and indexed YouTube videos dynamically per category/product via structured keyword & taxonomy scoring (`getRelatedVideosForTopic`) rather than static unrelated lists.

## ADR-018: Restrained Navbar Micro-Interactions & Unified Expandable `Ctrl/Cmd+K` Search
- **Context**: Static navigation links and plain search buttons lacked subtle active-indicator transitions, scroll responsiveness, and instant keyboard search access without adding new animation dependencies or cluttering the single-line bar.
- **Decision**: Leverage the installed `motion/react` library (`LayoutGroup`, `layoutId`, `AnimatePresence`, `useReducedMotion`) paired with CSS `150–200ms` transitions for tactile hover/press feedback, a shared `layoutId="navbar-active-indicator"` underline + highlight across nested routes, a passive scroll listener (`window.scrollY > 16` -> `h-14` to `h-12` + `border-edge-strong`), animated `NavigationDrawer` accordion open/close, and a single accessible `#navbar-search-input` toggled by click or `Ctrl/Cmd+K` routing straight into `/discover?q=...`.
- **Trade-offs**: Keeping a single `#navbar-search-input` node in the DOM that renders inline on `lg:+` and drops smoothly beneath the header on `<lg` avoids duplicate input IDs and horizontal crowding on `320px–768px`, while deferring immediately to `useReducedMotion()` and `@media (prefers-reduced-motion: reduce)`.

## ADR-016: Direct 4-Destination Primary Navigation & Contextual `SectionNav` (Supersedes ADR-008)
- **Context**: The earlier 6-group dropdown-only header (`Explore`, `Learn`, `Discover`, `Build`, `Videos`, `Community`) had overlapping taxonomies (`Explore` vs `Discover`, `Videos` competing with `Learn`) and forced users to open a menu even to visit a hub landing page.
- **Decision**: Consolidate top-level navbar links into **4 single-line direct `<Link>` destinations** (`Discover` -> `/discover`, `Learn` -> `/learn`, `Build` -> `/development`, `Community` -> `/community`) backed by a single shared taxonomy config (`navigation-config.ts`). Move contextual subsection navigation inside each destination hub (`CatalogueSidebar` on `/discover`; horizontally scrollable `SectionNav` on `Learn`, `Build`, and `Community` routes; expandable accordion subsections inside `NavigationDrawer` on mobile). Route both navbar Search and Homepage hero search to `/discover`.
- **Trade-offs**: Secondary sub-routes require 1 click via section landing pages or mobile accordions instead of hovering a giant mega-menu, trading mouse-hover shortcut density for immediate direct navigation clarity and zero duplicated menus.

## ADR-017: Near-Black Elevation Hierarchy & 3-Zone Marketplace Catalogue
- **Context**: The previous `#171717/#232323/#2b2b2b` dark mode looked gray-heavy, and `/discover` used a flat `<form>` filter bar instead of scannable left category navigation and live search.
- **Decision**: Recalibrate dark tokens around near-black depth steps (`#111111` canvas, `#171717` surface, `#1D1D1D` secondary surface, `#242424` elevated, `#2A2A2A` hover, `#303030`/`#414141` borders, `#F5F5F2`/`#B5B3AD`/`#94918A` typography, `#D97757` terracotta accent). Redesign `/discover` with a sticky collapsible `CatalogueSidebar` displaying real grouped `getPublishedToolCountsByType()` counts, debounced URL-synced `CatalogueSearch` with `/` keyboard shortcut and clear button, instant client `Grid`/`List` switcher (`ResourceCard`/`ResourceListRow`), `LoadingSkeleton`, and contextual right-hand `InstallationPanel` on `/discover/[slug]`.
- **Trade-offs**: URL query navigation for search/filtering triggers lightweight SSR transitions (`loading.tsx`) so filtered views remain shareable and crawlable cleanly without managing a second duplicated client store.


## ADR: Unified Global Search, Deterministic-First Course Recommender & Dedicated Build Studios

- **Decision**: Keep `executeGlobalSearch()` deterministic over PostgreSQL/catalog data in Next.js without requiring LangGraph per keystroke; use LangGraph (`CourseRecommendationState` in FastAPI) strictly for multi-step Learn goal analysis and ranking, with `deterministic_catalog` fallback when GenAI is offline.
- **Decision**: Route every Build discipline card to its own dedicated interactive route (`/build/claude-code`, `/creative-studio`, `/build/automation`, `/build/[slug]`) instead of redirecting to Marketly, while enriching individual workflow stages with live `matchMarketlyResourcesForStage()` matches (`Required` / `Recommended` / `Optional`).
- **Decision**: Persist `"New to Claude?"` onboarding progress in `systemSettings` (`user_onboarding:<userId>`) via `/api/onboarding` for signed-in users and `localStorage` for anonymous visitors—requiring zero schema migration while supporting progressive disclosure without mandatory login.
- **Decision**: Render `WorkflowTopologyVisual` via `next/dynamic(..., { ssr: false })` inside `BuildTopologyLazy` using lightweight CSS/SVG 3D perspective layers respecting `useReducedMotion()`, avoiding heavy WebGL/Three.js bundle overhead and headless test flakiness.
