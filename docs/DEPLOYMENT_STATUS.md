# Deployment Status & AI Handoff

Last updated: 2026-12-14 (Asia/Kolkata)

This file is the operational handoff for any future AI agent, developer, or maintainer continuing the live deployment. Read it before changing infrastructure, environment variables, provider integrations, or assistant behavior.

## 1. Repository and current production topology

- Repository: `SazzzNiziyan/claude-atlas`
- Default branch: `main`
- Last confirmed common application commit: `2fcaa4050b5d29ae3ea95310dadb0cf566d42d3d`
- Web: Render native Node service, `https://claude-atlas-web.onrender.com`
- GenAI: Render Docker service, root directory `services/genai`, `https://claude-atlas-genai.onrender.com`
- Database: Neon PostgreSQL
- Cache/rate-limit backend: Upstash Redis
- Chat model provider: OpenRouter
- Embedding provider: Google Gemini, model `gemini-embedding-001`, 768 dimensions
- MCP and A2A: implemented in the repository; not separately deployed at this time.
- Background jobs: intended to use bounded GitHub Actions jobs; do not assume a persistent worker is running.

### Render service identifiers

| Service | Render service ID | Runtime / root | Last known state |
|---|---|---|---|
| `claude-atlas-web` | `srv-dcforr8473hc73dbm3gg` | Native Node; repository root | Existing deployment was live before Node runtime redeploy; latest attempt failed during build |
| `claude-atlas-genai` | `srv-dcfqjui9lscs739rmbpg` | Docker; `services/genai` | Live; `/health` returned HTTP 200 |

Render dashboards:
- Web: https://dashboard.render.com/web/srv-dcforr8473hc73dbm3gg
- GenAI: https://dashboard.render.com/web/srv-dcfqjui9lscs739rmbpg

Do not put secret values, database URLs, API keys, or internal tokens in this file.

## 2. Provider and service configuration

### GenAI service required environment variables

- `INTERNAL_SERVICE_TOKEN` — high-entropy secret, at least 32 random characters; must exactly match the web service value.
- `DATABASE_URL` — Neon PostgreSQL connection string.
- `REDIS_URL` — Upstash Redis TLS URL (`rediss://`).
- `OPENROUTER_API_KEY` — chat completions.
- `GEMINI_API_KEY` — embedding generation.

Optional:
- `LANGSMITH_API_KEY` (and tracing configuration)
- `YOUTUBE_API_KEY`

### Web service required integration variables

- `GENAI_SERVICE_URL=https://claude-atlas-genai.onrender.com`
- `INTERNAL_SERVICE_TOKEN` — same value as GenAI.
- Existing Auth.js, Neon, and Redis variables remain configured separately.

Current provider defaults observed in code:
- OpenRouter base URL: `https://openrouter.ai/api/v1`
- Primary chat model: `openai/gpt-oss-120b:free`
- Fast chat model: `openai/gpt-oss-20b:free`
- Gemini embedding model: `gemini-embedding-001`
- Embedding dimensions: `768`

The current provider path is **not** dependent on `ANTHROPIC_API_KEY` or `OPENAI_API_KEY`. Do not reintroduce those as required secrets without an intentional architecture decision.

## 3. Latest deployment incident — Node 24 / Corepack

On 2026-12-14, the web service was changed from Node `22.24.0` to `24.24.0` to address repeated logs matching a Node TransformStream race/error. The Render build confirmed:

```text
Using Node.js version 24.24.0 via environment variable NODE_VERSION
```

The build then failed immediately:

```text
Internal Error: EROFS: read-only file system, unlink '/usr/bin/pnpm'
```

Cause: `corepack enable` attempted to replace the system `pnpm` executable in Render's read-only build environment. This is an environment command failure, not an application compile failure.

**Required web service commands:**

Build:
```bash
pnpm install --frozen-lockfile && pnpm --filter @claude-atlas/web db:migrate && pnpm --filter @claude-atlas/web build
```

Start:
```bash
pnpm --filter @claude-atlas/web start
```

Remove `corepack enable` from both commands. Keep `NODE_VERSION=24.24.0`. After saving, trigger one deployment and verify:
1. Logs show Node 24.24.0.
2. No `corepack enable` / `EROFS` failure.
3. Dependency installation completes.
4. Database migrations complete or are reported as already applied.
5. `next build` completes and deployment becomes Live.
6. `https://claude-atlas-web.onrender.com/api/health/live` returns HTTP 200.

Do not trigger repeated deploys while one is already running.

## 4. CI and code state

The application commit `2fcaa4050b5d29ae3ea95310dadb0cf566d42d3d` includes the merged PR that switched GenAI CI/provider assumptions to OpenRouter and Gemini. The corresponding GitHub Actions run passed:
- Database migrations, seed, and schema drift checks
- A2A checks
- GenAI Ruff and Pytest
- Web typecheck, lint, unit tests, and production build
- MCP checks

CI success is not equivalent to production end-to-end verification.

## 5. AI Assistant — current behavior and known gap

Request path:
1. Frontend submits to `apps/web/src/app/api/assistant/route.ts`.
2. Web route proxies to `POST /v1/assistant/query` on GenAI and authenticates using the shared internal bearer token.
3. GenAI builds/invokes the LangGraph assistant graph.
4. `services/genai/app/graphs/assistant_graph.py` classifies intent.
5. Current graph sends all intent classes through the same grounded RAG node.
6. RAG uses Gemini embeddings, hybrid PostgreSQL vector/full-text retrieval, and OpenRouter synthesis when approved documents are retrieved.

Important observed behavior:
- A generic greeting such as `hello` is classified as a generic tutorial/explanation request.
- If retrieval finds no approved documents, the pipeline returns a documentation fallback before calling OpenRouter.
- Therefore, a greeting may receive a “no approved documentation found” answer rather than a conversational greeting.
- If the user sees a completely blank response, do not assume this RAG fallback is the cause. Inspect the frontend assistant component, browser network response, web route status/body, and GenAI logs.

Next assistant tasks:
1. Confirm what the UI does for `hello`: blank, explicit error, or documentation fallback.
2. If blank/error, trace frontend response parsing/rendering and the `/api/assistant` proxy response first.
3. Add a deliberate greeting/capability fast path for greetings and “what can you do?” without weakening RAG grounding for technical questions.
4. Verify a technical question that should match an indexed approved document.
5. Verify real OpenRouter completion and Gemini embedding calls; do not rely only on `/health`.
6. Replace the stale frontend error hint mentioning `ANTHROPIC_API_KEY` and `OPENAI_API_KEY` with provider-accurate wording (OpenRouter/Gemini or a generic server configuration message).

Relevant code:
- `apps/web/src/app/api/assistant/route.ts`
- `services/genai/app/main.py`
- `services/genai/app/graphs/assistant_graph.py`
- `services/genai/app/rag/pipeline.py`
- `services/genai/app/rag/embeddings.py`
- `services/genai/app/rag/retriever.py`
- `services/genai/app/llm.py`

## 6. Gemini embedding migration / retrieval caution

Migration `0012_gemini_embeddings.sql` adds `document_chunks.embedding_768 vector(768)` and related metadata/indexing. Legacy 1536-dimensional vectors are not automatically transformed into 768-dimensional Gemini vectors. Existing chunks may require re-embedding before dense retrieval can use them; full-text retrieval may still work.

Before running a re-embedding operation:
- Inspect production row counts and embedding model metadata.
- Verify the exact supported command/module and its batch/retry behavior.
- Estimate Gemini usage and database load.
- Run a bounded test batch first.
- Never truncate or overwrite production document chunks as a shortcut.

## 7. Operational rules for future agents

- Read this file, `KNOWN_LIMITATIONS.md`, `ARCHITECTURE_DECISIONS.md`, and `docs/DEPLOYMENT_RENDER.md` before infrastructure or provider changes.
- Do not ask the owner to use Claude Code or Claude; that tool/account access is unavailable. Work directly through the connected GitHub/Render workflow or provide exact manual dashboard steps.
- Do not expose or copy secrets into commits, logs, chat, or documentation.
- Make changes on a feature/documentation branch and open a PR; do not push unreviewed broad changes straight to `main`.
- Preserve the current OpenRouter + Gemini provider architecture unless the owner explicitly approves a change.
- Keep deployment observations separate from assumptions. Mark each item as verified, pending, or unverified.
- Do not declare the app or assistant production-ready until actual user-facing requests, provider calls, database retrieval, and logs have been checked.
- The web-only `render.yaml` is not the complete live infrastructure definition. Review the manual Render GenAI service before applying infrastructure changes.
