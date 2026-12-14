# Claude Atlas — GenAI Readiness & Service Deployment Guide

This document reflects the actual implementation of `services/genai`, `services/mcp`, `services/a2a`, and `apps/web` as verified in the repository.

---

## 1. LLM & Embedding Provider Architecture

| Operation | Provider | Env Vars | Notes |
| :--- | :--- | :--- | :--- |
| **Primary / Fast Chat** (`LLM_PROVIDER=openrouter`, default) | OpenRouter (`https://openrouter.ai/api/v1`) | `OPENROUTER_API_KEY`, `OPENROUTER_BASE_URL`, `OPENROUTER_MODEL` (optional override), `PRIMARY_CHAT_MODEL` (`nvidia/nemotron-3-ultra-550b-a55b:free`), `FAST_CHAT_MODEL` (`openai/gpt-oss-20b:free`) | Uses `ChatOpenAI` with `reasoning.effort="low"` and `exclude=True`; structured outputs use `invoke_structured()` (prompt-injected JSON Schema + Pydantic validation + bounded retries) because Nemotron 3 Ultra does not support `response_format`. |
| **Primary Chat** (`LLM_PROVIDER=openai`) | OpenAI (`https://api.openai.com/v1`) | `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL` (default `gpt-4o-mini`) | Independent `ChatOpenAI` configuration; never silently falls back to OpenRouter on failure. |
| **Dense Embeddings** | Google Gemini (`gemini-embedding-001`) | `GEMINI_API_KEY`, `EMBEDDING_MODEL`, `EMBEDDING_DIMENSIONS` (`768`) | Truncated 768-d vectors are L2-normalized before storage/querying against `document_chunks.embedding_768` (migration `0012`). |

### Error Normalization & Retry Policy
- `LLM_TIMEOUT_SECONDS` (default `60.0`), `LLM_MAX_RETRIES` (default `2`).
- `EMBEDDING_TIMEOUT_SECONDS` (default `30.0`), `EMBEDDING_MAX_RETRIES` (default `3`, batch size `100`).
- Failures map to normalized categories (`missing_api_key`, `invalid_api_key`, `insufficient_quota`, `rate_limited`, `unsupported_model`, `network_error`, `server_error`, `empty_response`) without leaking API keys or response bodies.

---

## 2. Health Checks & Provider Diagnostics

### GenAI Service (`services/genai`)
- `GET /health`: Backward-compatible liveness + sanitized configuration flags (`openrouter_configured`, `openai_configured`, `gemini_embeddings_configured`, active `chat_model`, `embedding_model`, `embedding_dimensions`).
- `GET /health/live`: Lightweight process liveness (`200 {"status": "ok"}`).
- `GET /health/ready`: Verifies Neon PostgreSQL (`SELECT 1` → `200` / `503`) and optional Redis (`PING`, falling back to `in_process` if unavailable).
- `POST /v1/diagnostics/providers`: Protected by `Authorization: Bearer <INTERNAL_SERVICE_TOKEN>`. Verifies OpenAI, OpenRouter, and Gemini via authenticated metadata requests (`run_inference: false`) or a single minimal probe (`run_inference: true`, `max_tokens=16`). Never exposes secrets.

### MCP & A2A Services
- `services/mcp`: `GET /health` → `200 {"status":"ok","service":"claude-atlas-mcp"}` (exempt from `MCP_AUTH_TOKEN` so Render health checks pass while `/mcp` stays bearer-protected).
- `services/a2a`: `GET /health` & `GET /.well-known/agent-card.json` are public; JSON-RPC/REST task routes require `Authorization: Bearer <A2A_API_KEY>`.

---

## 3. Remaining Services Deployment Plan (Render)

### Deployment Status & Order
1. **Database & Cache (Already Live):** Neon PostgreSQL (`pgvector`, migrations `0001`–`0012`) + Upstash Redis.
2. **GenAI Service (`claude-atlas-genai`, Already Live — update on PR merge):**
   - Root Dir: `services/genai` (Docker: `services/genai/Dockerfile`, port `8000`)
   - Health Check Path: `/health/live` (or `/health`)
   - Required Env Vars: `DATABASE_URL`, `REDIS_URL`, `INTERNAL_SERVICE_TOKEN`, `LLM_PROVIDER`, `OPENROUTER_API_KEY` (and/or `OPENAI_API_KEY`), `GEMINI_API_KEY`, `PRIMARY_CHAT_MODEL`, `FAST_CHAT_MODEL`, `EMBEDDING_MODEL=gemini-embedding-001`, `EMBEDDING_DIMENSIONS=768`.
3. **Web Service (`claude-atlas-web`, Already Live — declared in `render.yaml`):**
   - Build: `pnpm install --frozen-lockfile && pnpm --filter @claude-atlas/web db:migrate && pnpm --filter @claude-atlas/web build`
   - Start: `pnpm --filter @claude-atlas/web start`
   - Health Check Path: `/api/health/live`
   - Required Env Vars: `DATABASE_URL`, `REDIS_URL`, `AUTH_SECRET`, `AUTH_TRUST_HOST=true`, `NEXTAUTH_URL`, `NEXT_PUBLIC_SITE_URL=https://claude-atlas-web.onrender.com`, `GENAI_SERVICE_URL=https://claude-atlas-genai.onrender.com`, `INTERNAL_SERVICE_TOKEN`.
4. **MCP Service (`claude-atlas-mcp`, Ready for Deployment):**
   - Runtime: Docker (`services/mcp/Dockerfile`, port `8001`)
   - Start: `python -m src.server`
   - Health Check Path: `/health`
   - Required Env Vars: `DATABASE_URL`, `MCP_HOST=0.0.0.0`, `MCP_PORT=8001`, `MCP_TRANSPORT=streamable-http`, `MCP_AUTH_TOKEN` (≥ 16 chars; server refuses non-loopback bind without it).
5. **A2A Service (`claude-atlas-a2a`, Ready for Deployment — depends on `claude-atlas-genai`):**
   - Runtime: Docker (`services/a2a/Dockerfile`, port `8002`)
   - Start: `uvicorn src.server:app --host 0.0.0.0 --port 8002`
   - Health Check Path: `/health`
   - Required Env Vars: `GENAI_SERVICE_URL=https://claude-atlas-genai.onrender.com`, `INTERNAL_SERVICE_TOKEN`, `A2A_API_KEY` (≥ 16 chars), `A2A_PUBLIC_URL=https://claude-atlas-a2a.onrender.com`.
6. **Background Worker (`services/genai/app/workers/runner.py`, Optional):**
   - Render Free tier does not provide always-on free Background Workers; keep scheduled catalog/source jobs on GitHub Actions unless a paid Render Background Worker is approved.

### Expected Free-Tier Limitations
- Render Free Web Services spin down after 15 minutes of inactivity; cold starts on `claude-atlas-genai` can exceed 12–30 seconds and trigger timeouts on the first `/api/assistant` call after idle.
- Render Free tier has no persistent local disk or always-on background worker.

---

## 4. RAG Retrieval & Controlled Fallback Strategy
- **Intent Classification (`services/genai/app/graphs/assistant_graph.py`):** Broad learning queries (e.g. `"I want to learn MCP from beginner to advanced."`) keep `source_type_filter=None` so tutorials, official docs, MCP tools, and workflows are all eligible.
- **3-Attempt Hybrid Retrieval (`services/genai/app/rag/retriever.py`, `hybrid_retrieve_pg_with_diagnostics`):**
  1. **Strict Hybrid:** Dense (`document_chunks.embedding_768` matching `embedding_model='gemini-embedding-001'`) + `websearch_to_tsquery` lexical search, strictly restricted to `knowledge_documents.is_approved = TRUE`.
  2. **Broadened Source Filter:** If a `source_type_filter` was set and Attempt 1 returns `< 2` chunks, retries without `source_type_filter` while preserving `is_approved = TRUE` and embedding-model compatibility.
  3. **Explicit OR Lexical Fallback:** If lexical results are still empty, builds a parameterized stopword-filtered `to_tsquery('english', ...)` OR expression via `build_or_tsquery()` and fuses via RRF.
- **Diagnostics & Limitations:** `RetrievalDiagnostics` logs sanitized counts and `fallback_strategy` without exposing SQL, credentials, or raw user queries. Production Neon `embedding_768` coverage remains unverified from offline workspaces without production `DATABASE_URL`.
