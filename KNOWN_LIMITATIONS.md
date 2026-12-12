# KNOWN_LIMITATIONS.md

Honest tracking of architectural constraints, environment blockers, and verification boundaries.

## External Services & Runtime Blockers in Current Local Workspace
1. **Docker Desktop Daemon Not Running**: `docker-compose.yml` and service Dockerfiles are implemented, and SQL migrations (`0001_initial.sql`, `0002_youtube_learning_hub.sql`) are verified structurally, but live container startup (`postgres`, `redis`, `genai`, `worker`, `mcp`, `a2a`, `web`) requires starting Docker Desktop.
2. **PostgreSQL & Redis Live Integration**: No host `psql` or `redis-server` binary is installed on PATH; live execution of `pnpm db:migrate`, `pnpm db:seed`, `hybrid_retrieve_pg`, `recommend_indexed_videos`, and Redis `blpop` worker loops is **blocked pending running Postgres + Redis** (`docker compose up -d postgres redis`).
3. **External Credentials (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `LANGSMITH_API_KEY`, `SANITY_*`, `YOUTUBE_API_KEY`)**: Unset in local environment.
   - `ANTHROPIC_API_KEY` / `OPENAI_API_KEY`: FastAPI `/v1/assistant/query` and `/v1/rag/ingest` explicitly return `503 SERVICE_NOT_CONFIGURED` rather than fabricating responses.
   - `YOUTUBE_API_KEY`: Optional. When unset, `PublicYouTubeProvider` uses official YouTube oEmbed + official channel Atom RSS feeds + manual HTTPS URL intake (`PublicYouTubeProvider` live oEmbed verification succeeded with HTTP 200 on all 12 curated reference videos during development!). Global keyword search across arbitrary non-seeded channels requires `YOUTUBE_API_KEY` in production.
4. **Video Transcripts**: YouTube oEmbed and Atom RSS do not supply full video transcripts (`transcript_available=false` on metadata-only seeds); `ingest_video_to_rag` explicitly marks these as `metadata_only` so the assistant never pretends to have watched them or invents timestamps.
