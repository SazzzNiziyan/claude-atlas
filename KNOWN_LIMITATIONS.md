# KNOWN_LIMITATIONS.md

Honest tracking of architectural constraints, environment blockers, and verification boundaries.

## External Services & Runtime Blockers in Current Local Workspace
1. **Docker Desktop Daemon Not Running**: `docker-compose.yml` and service Dockerfiles are implemented, and the PostgreSQL SQL migration (`0001_initial.sql`) is verified structurally, but live container startup (`postgres`, `redis`, `genai`, `worker`, `mcp`, `a2a`, `web`) was not executed because the Windows Docker Desktop Linux engine pipe is not started.
2. **PostgreSQL & Redis Live Integration**: No host `psql` or `redis-server` binary is installed on PATH; live execution of `pnpm db:migrate`, `pnpm db:seed`, `hybrid_retrieve_pg`, and Redis `blpop` worker loops is **blocked pending starting Postgres + Redis** (`docker compose up -d postgres redis`).
3. **External LLM, Embedding, LangSmith & Sanity Credentials**: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `LANGSMITH_API_KEY`, and `NEXT_PUBLIC_SANITY_PROJECT_ID` / `SANITY_API_READ_TOKEN` are unset in this environment.
   - All integrations use the real official SDKs (`langchain-anthropic`, `langchain-openai`, `langsmith`, `@sanity/client`).
   - FastAPI `/v1/assistant/query` and `/v1/rag/ingest` explicitly return HTTP `503 SERVICE_NOT_CONFIGURED` when API keys are missing rather than fabricating responses.
   - Unit and evaluation tests verify chunking, RRF fusion, guardrails, LangGraph HITL `interrupt()`/`resume()`, MCP tools, and A2A JSON-RPC execution using explicit test dependency injection (`fetcher_fn`, `retriever_fn`, `llm_fn`, `query_fn`, `InMemoryTestCatalog`).
4. **Live End-to-End Browser Run**: `apps/web/e2e/smoke.spec.ts` and `playwright.config.ts` are implemented, while live Chromium E2E execution depends on Playwright browser binaries and running services.
