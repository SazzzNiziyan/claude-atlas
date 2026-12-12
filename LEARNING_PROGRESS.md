# LEARNING_PROGRESS.md

Tracks the project owner's technical progression through building **Claude Atlas**.

## Current Stage
- **Stage 1**: Repository initialization, architecture blueprint, environment configuration, and infrastructure scaffolding.

## Completed Modules
- [x] **Stage 1 (In Progress)**: Monorepo structure, Docker Compose topology, environment contract (`.env.example`), CI blueprint, and teaching baseline.
- [ ] **Stage 2**: PostgreSQL + pgvector normalized schema, Drizzle ORM migrations, Sanity CMS editorial schemas.
- [ ] **Stage 3**: Python FastAPI GenAI service (RAG, hybrid search, guardrails, LangGraph discovery & human-in-the-loop approval, cost tracking).
- [ ] **Stage 4**: Read-only Claude Atlas MCP server, standalone A2A interoperable agent, Redis-backed worker.
- [ ] **Stage 5**: Next.js App Router editorial UI (Discovery, Education, Creative Studio, Development, Automation, Mastery, Assistant).
- [ ] **Stage 6**: Auth.js + RBAC, Marketplace submissions & moderation, Community, Admin console & observability.
- [ ] **Stage 7**: Full test suites (unit, integration, security, evals, E2E), production build, deployment docs.

## Concepts Covered So Far
1. Polyglot service boundaries: Next.js App Router (BFF/SSR/UI) vs. FastAPI (Python GenAI/ML ecosystem).
2. Source-of-truth separation: PostgreSQL (relational + vector operational state) vs. Sanity CMS (editorial content).
3. Environment & secret hygiene via `.env.example`.
