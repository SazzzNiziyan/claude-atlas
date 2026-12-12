# LEARNING_PROGRESS.md

Tracks the project owner's technical progression through building **Claude Atlas**.

## Current Stage
- **Stage 3**: Python FastAPI GenAI service (RAG, hybrid retrieval, guardrails, cost tracking, LangGraph multi-agent discovery & HITL approval, LangSmith evals).

## Completed Modules
- [x] **Stage 1**: Monorepo structure, Docker Compose topology, environment contract (`.env.example`), CI blueprint, and teaching baseline.
- [x] **Stage 2**: Normalized 32-table PostgreSQL + `pgvector` schema (`drizzle-orm`), SQL migration with HNSW + GIN indexes, idempotent seed script, Sanity CMS editorial studio & GROQ client, verified with Vitest (`4/4` tests passing) & `tsc --noEmit`.
- [ ] **Stage 3 (In Progress)**: FastAPI GenAI service, hybrid RAG, hard/soft guardrails, cost controls, LangGraph discovery + HITL, and evaluation suite.
- [ ] **Stage 4**: Read-only Claude Atlas MCP server, standalone A2A interoperable agent, Redis-backed worker.
- [ ] **Stage 5**: Next.js App Router editorial UI (Discovery, Education, Creative Studio, Development, Automation, Mastery, Assistant).
- [ ] **Stage 6**: Auth.js + RBAC, Marketplace submissions & moderation, Community, Admin console & observability.
- [ ] **Stage 7**: Full test suites (unit, integration, security, evals, E2E), production build, deployment docs.
