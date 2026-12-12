# TECHNICAL_CONCEPTS.md

Reference guide explaining core engineering concepts implemented in **Claude Atlas**.

1. **Hybrid Retrieval (Dense Vector + Sparse FTS)**: Combines pgvector cosine similarity (`<=>`) with PostgreSQL `tsvector`/`ts_rank_cd` lexical search via Reciprocal Rank Fusion (RRF).
2. **Hard vs. Soft Guardrails**: Deterministic code boundaries (SSRF IP/host blocking, schema validation, RBAC, rate limits, human approval gates) vs. probabilistic/semantic checks (prompt-injection heuristics, citation grounding validation).
3. **Human-in-the-Loop (HITL) Checkpointing**: LangGraph persists graph state before publication (`interrupt()`), requiring explicit human moderator/admin approval before publishing tools or YouTube videos.
4. **MCP vs. A2A**: MCP standardizes model-to-tool/resource access (`search_tools`, `search_videos`, `get_video_details`); A2A standardizes cross-agent discovery (`/.well-known/agent-card.json`) and task delegation.
5. **YouTube Provider Abstraction & Quota Protection**: Combines `YouTubeDataAPIProvider` (Data API v3) and `PublicYouTubeProvider` (oEmbed + official Atom RSS feeds) behind a shared `YouTubeSearchCache` (Redis/local TTL) so repeated searches do not exhaust API quotas and failed YouTube requests never break core site pages.
6. **Official YouTube Embedding & Availability State Machine**: Tracks `available`, `unavailable`, `private`, `deleted`, `age_restricted`, and `embed_disabled` in `videos` + `video_verification_history`, falling back from the official `youtube-nocookie.com/embed` iframe to a clear "Open on YouTube" notice when embedding is restricted.
7. **Duplicate Video Detection**: Enforces a `UNIQUE` index on `videos.youtube_video_id` after canonicalizing `watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`, and `/live/` URLs via `extract_youtube_video_id()`.
8. **Development Browsing vs. Production Runtime**: During development, interactive web research helps curate and cross-check official channels; in deployed production, the app uses ONLY `YouTubeDataAPIProvider` (with `YOUTUBE_API_KEY`), `PublicYouTubeProvider` (oEmbed + Atom RSS), and moderator-approved submissions.
