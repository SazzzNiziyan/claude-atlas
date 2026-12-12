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
