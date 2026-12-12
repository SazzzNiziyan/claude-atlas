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
  - `INTERNAL_SERVICE_TOKEN` (`openssl rand -hex 32`)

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
> **Development Seed Accounts** (change passwords immediately in non-local environments; default dev password comes from `SEED_USER_PASSWORD` or `AtlasDev!2026`):
> - Admin: `admin@claudeatlas.local`
> - Moderator: `moderator@claudeatlas.local`
> - Contributor: `contributor@claudeatlas.local`

## 4. Full Stack Container Deployment
```bash
docker compose up --build -d
```
Services exposed:
- Web App (`apps/web`): `http://localhost:3000`
- FastAPI GenAI (`services/genai`): `http://localhost:8000` (`/health`, `/docs`)
- Read-Only MCP Server (`services/mcp`): `http://localhost:8001`
- A2A Interoperable Agent (`services/a2a`): `http://localhost:8002/.well-known/agent-card.json`

## 5. Verification Checklist
```bash
# TypeScript, ESLint, Vitest & Production Build
pnpm --filter @claude-atlas/web typecheck
pnpm --filter @claude-atlas/web lint
pnpm --filter @claude-atlas/web test
pnpm --filter @claude-atlas/web build

# Python GenAI, Guardrails, RAG, Evals, MCP & A2A tests
pytest services/genai/tests services/mcp/tests services/a2a/tests -v
```
