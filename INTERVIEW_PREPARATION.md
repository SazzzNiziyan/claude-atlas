# INTERVIEW_PREPARATION.md

Curated system-design and implementation interview questions grounded in **Claude Atlas**.

## Core Architecture & GenAI
1. **Q: Why separate the Next.js web tier from the Python FastAPI GenAI tier?**
   **A:** Next.js excels at editorial SSR and Auth.js session handling, while FastAPI hosts stateful LangGraph checkpoints, `pgvector` hybrid retrieval, Python `mcp`/`a2a-sdk` integrations, and centralized AI budget/guardrail enforcement.
2. **Q: How do you guarantee an AI discovery pipeline cannot auto-publish unverified tools or videos?**
   **A:** LangGraph `ReviewCoordinator` persists a `pending` `review_queues` record and pauses via `interrupt()`, and YouTube discovery inserts `videos` with `review_status='pending'` and `publication_status='draft'`. Publication occurs only upon explicit `moderator`/`admin` approval.

## YouTube Integration, Search, Caching & Reliability
3. **Q: How do you design YouTube discovery so the platform works both with and without `YOUTUBE_API_KEY`?**
   **A:** Behind a `YouTubeProvider` protocol: `YouTubeDataAPIProvider` queries YouTube Data API v3 (`search` + `videos` endpoints) when `YOUTUBE_API_KEY` is set; `PublicYouTubeProvider` falls back to official public YouTube oEmbed (`https://www.youtube.com/oembed`) and official channel Atom RSS feeds (`feeds/videos.xml`), plus manual HTTPS URL intake.
4. **Q: How do you handle YouTube Data API quota limits and duplicate video ingestion?**
   **A:** First, normalize all URL forms (`watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`) to the canonical 11-character `youtube_video_id` (`UNIQUE` index in PostgreSQL) and short-circuit duplicates before insertion. Second, cache search responses in Redis (`YouTubeSearchCache`) with configurable TTL so repeated queries reuse cached candidates at zero quota cost.
5. **Q: How do you prevent broken embeds when a creator deletes, privatizes, or disables embedding on a video?**
   **A:** Store `availability_status` (`available`, `unavailable`, `private`, `deleted`, `age_restricted`, `embed_disabled`) and `embedding_allowed` in `videos`, audit every check in `video_verification_history`, and render a graceful fallback card linking to the canonical YouTube URL whenever `availability_status !== 'available' || !embedding_allowed`.
6. **Q: How does RAG avoid hallucinating video contents or timestamps when transcripts are missing?**
   **A:** `ingest_video_to_rag` sets `metadata.grounding_type` to `"transcript"` only when verified captions are ingested, and `"metadata_only"` otherwise. The RAG system prompt and UI badges strictly surface that basis and forbid fabricating timestamps or claiming to have watched metadata-only videos.
7. **Q: How do you prevent a YouTube outage from breaking Claude Atlas?**
   **A:** Videos are rendered from locally persisted PostgreSQL metadata (never hot-looping external YouTube APIs on page view), search/discovery calls have bounded HTTP timeouts and Redis caching, and SSR catalog queries degrade cleanly without taking down Discovery, Education, or Assistant routes.

## External Ecosystem Discovery, Deduplication & Governance
8. **Q: How does Claude Atlas legally and accurately aggregate 600+ ecosystem tools without scraping blocked routes or overclaiming completeness?**
   **A:** Each connector fetches `robots.txt` first (`parse_robots_disallows`), uses permitted public registries/sitemaps/`llms.txt`/GitHub manifests (and documented APIs like `claudemarket.ai/api`), respects disallowed routes, and persists `access_status` (`complete` vs `partial`), `imported_count`, `total_available_estimate`, and `inaccessible_sections` directly in `sources` and `source_discovery_logs`.
9. **Q: When the same plugin or MCP server exists on both `anthropics/claude-plugins-official` and a community marketplace, how do you avoid duplicates?**
   **A:** `deduplicate_candidates` normalizes canonical URLs and `(tool_type, name)` keys, always selecting `is_official=True` as the primary canonical `tools` row while linking secondary appearances through `tool_source_provenance`. Administrators can also merge any remaining duplicate manually via `/api/admin/sources` (`merge_duplicate`).
10. **Q: Why must AI-discovered or external-source updates queue for human approval instead of going live immediately?**
    **A:** Upstream community feeds can contain prompt injections, broken or malicious URLs, or misclassified security permissions. Routing synced candidates to `review_queues` (`status='pending'`) preserves a mandatory human gate enforced at the API/DB boundary.

## UI/UX Architecture, Dark Mode & Accessibility
11. **Q: How did you eliminate dark-mode flashing (FOUC) in Next.js App Router SSR?**
    **A:** Since the server does not know a guest visitor's `localStorage` choice or OS color scheme, we inject a small inline `<script>` in `<head>` in `layout.tsx` before paint (`suppressHydrationWarning` on `<html>`) that resolves `"light" | "dark" | "system"` immediately and toggles `.dark` + `documentElement.style.colorScheme`, then `ThemeProvider` attaches a `matchMedia` listener for `"system"` live updates.
12. **Q: How did you ensure the desktop navbar never wraps multi-word labels while remaining accessible on mobile and keyboard-only workflows?**
    **A:** Reduced the horizontal bar from 10 flat items to 6 single-word top-level groups (`Explore`, `Learn`, `Discover`, `Build`, `Videos`, `Community`) with `whitespace-nowrap`, `aria-expanded`, `aria-haspopup="menu"`, `ArrowDown`/`Escape`/outside-pointer close, plus a mobile drawer (`<lg`) containing expandable accordion sections and `>= 44px` (`min-h-11`) targets.

## Data Integrity, Provenance & Scheduled Refresh Jobs
13. **Q: How do you separate external metadata signals from community engagement so unverified stats are never fabricated?**
    **A:** Upstream telemetry (e.g., GitHub `stargazers_count`, Smithery `useCount`, SPDX licenses, and `origin_kind`) lives on verified source fields with null/zero defaults when unavailable, whereas `average_rating`, `rating_count`, and `bookmark_count` strictly aggregate user rows in PostgreSQL. UI components render `"No reviews yet"` instead of `0.0` or placeholder stars when `ratingCount === 0`.
14. **Q: How does the scheduled source refresh worker handle partial external failures and idempotency?**
    **A:** Redis worker jobs carry a deterministic `job_id` checked against an `atlas:jobs:done:<job_id>` TTL key so retries are idempotent. Inside `run_scheduled_source_refresh()`, each source runs inside an isolated `try/except`: a single failing registry increments `sources.failed_count` and logs `last_error` without aborting remaining sources or auto-publishing unreviewed candidates.

## Navigation Information Architecture & Marketplace Catalogue Design
15. **Q: Why did you replace the 6-group dropdown navigation with 4 direct links (`Discover`, `Learn`, `Build`, `Community`) and contextual subnavigation?**
    **A:** Six dropdown triggers introduced overlapping destinations (`Explore` vs. `Discover`, `Videos` vs. `Learn`) and forced extra clicks to open hub landing pages. Consolidating onto 4 direct `<Link>` hubs backed by a single `navigation-config.ts` taxonomy makes main section navigation instant while moving intra-section links cleanly into contextual `SectionNav` strips, `/discover`'s `CatalogueSidebar`, and mobile drawer accordions.
16. **Q: How does the `/discover` 3-zone Marketplace catalogue keep client responsiveness snappy without duplicating database filtering logic?**
    **A:** `CatalogueSearch` uses a 260ms debounced direct `router.push` (updating `q`, `type`, `origin`, `difficulty`, `surface`, and `sort` URL search params cleanly with `/` keyboard shortcut and instant clear while `discover/loading.tsx` streams immediate `LoadingSkeleton` feedback), while `CatalogueResultsShell` handles the Grid/List layout toggle locally in client state.
17. **Q: Why adapt the `/discover/[slug]` `InstallationPanel` by `toolType` instead of rendering one uniform card?**
    **A:** An MCP server or CLI plugin benefits immediately from one-click copyable install commands and `.mcp.json` configuration blocks paired with security/permissions callouts, whereas a Claude Academy course or documentation entry needs a clear **Start Learning** CTA. Rendering strictly the fields that exist (`permissionsNotes`, `installCommand`, `configSnippet`, `versions`) avoids empty placeholder cards while tailoring the primary user action.
18. **Q: How do you implement shared active-tab underline animations and `Ctrl/Cmd+K` search in the navbar without layout shift or duplicate DOM inputs?**
    **A:** Wrapping the 4 primary links in Motion's `LayoutGroup` with a `layoutId` underline animates indicator movement cleanly across nested route groups (`usePathname` prefix matching) while gating transitions with `useReducedMotion()`. For global search, mounting a single `#navbar-search-input` inside `<header>` that positions inline at `lg:+` and drops full-width below the bar on `<lg` prevents duplicate element IDs and horizontal overflow across `320px–1920px`.


## Redesign Architecture Interview Talking Points

1. **Why separate Global Search from Learn Course Recommendation?** Global header search needs sub-100ms deterministic lookup across 17 content types even if the Python GenAI service is unreachable. Learn goal recommendation ("I am a beginner and want to build an AI agent") benefits from intent extraction, difficulty estimation, prerequisite mapping, and explanation via LangGraph (`analyze_intent -> evaluate_relevance -> rank_and_explain`), with deterministic catalog fallback.
2. **How do you prevent Build workflows from showing fabricated tools?** Every workflow stage carries a `marketlyQuery`, and `enrichStagesWithMarketly()` joins stages against live `listPublishedTools()` records at request time, emitting `Required` / `Recommended` / `Optional` links only when real verified records match.
3. **How does `"New to Claude?"` work for both anonymous visitors and authenticated users?** Visitors explore and check off steps immediately via `localStorage`; authenticated users additionally sync `{ goalId, customObjective, experienceLevel, completedSteps }` to `/api/onboarding` backed by PostgreSQL `systemSettings`.
