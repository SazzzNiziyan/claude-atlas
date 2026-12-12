# Claude Atlas — Production Deployment & Operations Guide

## 1. Prerequisites
- Docker & Docker Compose v2+
- Node.js 22+ & `pnpm` 10+ (for local development)
- Python 3.12+ (for local GenAI/MCP/A2A development)
- External Provider Credentials (required for live LLM/Embeddings/Tracing/CMS):
  - `ANTHROPIC_API_KEY`
  - `OPENAI_API_KEY` (for `text-embedding-3-small`)
  - `LANGSMITH_API_KEY` (optional, recommended for tracing/experiments)
  - `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `SANITY_API_READ_TOKEN`
  - `AUTH_SECRET` (`openssl rand -base64 32`)
  - `INTERNAL_SERVICE_TOKEN` (`openssl rand -hex 32`) — **required**, identical in web and GenAI, ≥16 chars, not a placeholder. There is no default: if it is missing, GenAI rejects every internal call (including the assistant) with 401.
  - `REDIS_URL` — used by GenAI (rate limit, semantic cache) and by the web app (sign-in/registration rate limits). Without it, limits are per-process only.
  - `SANITY_WEBHOOK_SECRET` — must match the secret configured on the Sanity GROQ webhook (header `sanity-webhook-signature: t=…,v1=…`).

## 2. Environment Setup
```bash
cp .env.example .env
# Populate real secrets in .env (never commit .env)
```

## 3. Booting Infrastructure & Applying Migrations
```bash
# 1. Start PostgreSQL (with pgvector) and Redis
docker compose up -d postgres redis

# 2. Run SQL migrations & seed initial RBAC roles, sources, and catalog metadata
pnpm db:migrate
pnpm db:seed
```
> **Development Seed Accounts** (change passwords immediately in non-local environments; default dev password comes from `SEED_USER_PASSWORD` or `AtlasDev!2026`. With `NODE_ENV=production` the seed **refuses to run** unless `SEED_USER_PASSWORD` is set):
> - Admin: `admin@claudeatlas.local`
> - Moderator: `moderator@claudeatlas.local`
> - Contributor: `contributor@claudeatlas.local`

## 4. Full Stack Container Deployment
```bash
docker compose up --build -d
```
Services exposed:
- Web App (`apps/web`): `http://localhost:3000`
- FastAPI GenAI (`services/genai`): `http://localhost:8000` (`/health`, `/docs`) — published on `127.0.0.1` only; other services reach it as `http://genai:8000` on the Compose network
- Read-Only MCP Server (`services/mcp`): `http://localhost:8001`
- A2A Interoperable Agent (`services/a2a`): `http://localhost:8002/.well-known/agent-card.json`

## 5. Verification Checklist
```bash
# TypeScript, ESLint, Vitest & Production Build
pnpm --filter @claude-atlas/web typecheck
pnpm --filter @claude-atlas/web lint
pnpm --filter @claude-atlas/web test
pnpm --filter @claude-atlas/web build

# Python: run each service separately from its own directory (mcp and a2a both
# ship a top-level `src` package and cannot share one pytest process)
(cd services/genai && python -m pytest && ruff check .)
(cd services/mcp && python -m pytest && ruff check .)
(cd services/a2a && python -m pytest && ruff check .)

# Live database checks (throwaway container, never your real DB)
docker run -d --rm --name atlas-test-pg -e POSTGRES_USER=claude_atlas \
  -e POSTGRES_PASSWORD=testpassword -e POSTGRES_DB=claude_atlas -p 55432:5432 pgvector/pgvector:pg17
cd apps/web
export DATABASE_URL=postgresql://claude_atlas:testpassword@localhost:55432/claude_atlas
pnpm db:migrate && pnpm db:migrate   # second run must skip everything
pnpm db:seed
RUN_DB_INTEGRATION=1 pnpm test       # adds schema-drift + hardening integration tests
docker stop atlas-test-pg
```

## 6. Continuous Integration (`.github/workflows/ci.yml`)
| Job | What it proves |
|---|---|
| `web-ci` | `pnpm install --frozen-lockfile`, typecheck, lint, vitest (DB tests skipped), production build |
| `db-integration` | Migrations apply on a fresh pgvector DB, re-apply idempotently, seed succeeds, and `schema.ts` matches the live DB (`RUN_DB_INTEGRATION=1`) |
| `python-ci` (matrix `genai`, `mcp`, `a2a`) | Per-service isolated venv, `ruff check`, `pytest` |

pnpm's version comes only from `packageManager` in the root `package.json`; do not add `version:` to `pnpm/action-setup`. The root `.npmrc` hoists ESLint plugins (required by pnpm 10 + `eslint-config-next`).
