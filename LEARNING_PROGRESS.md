# LEARNING_PROGRESS.md

Tracks the project owner's technical progression through building **Claude Atlas**.

## Current Stage
- **Stage 4**: Read-only Claude Atlas MCP server (`mcp` v2 SDK) and standalone A2A interoperable agent (`a2a-sdk` v1.4).

## Completed Modules
- [x] **Stage 1**: Monorepo structure, Docker Compose topology, environment contract (`.env.example`), CI blueprint, and teaching baseline.
- [x] **Stage 2**: Normalized 32-table PostgreSQL + `pgvector` schema (`drizzle-orm`), SQL migration with HNSW + GIN indexes, idempotent seed script, Sanity CMS editorial studio & GROQ client (`4/4` tests passing).
- [x] **Stage 3**: Python FastAPI GenAI service — hard/soft guardrails (SSRF, secret redaction, prompt injection, rate limits, citations), cost optimization (model routing, prompt caching, semantic cache, token limits), hybrid pgvector+FTS RRF RAG, LangGraph multi-agent discovery with mandatory `interrupt()` human approval, reproducible evals (`14/14` pytest passing, `ruff check` 0 errors).
- [ ] **Stage 4 (In Progress)**: Read-only MCP server (6 tools) & standalone A2A interoperable agent.
- [ ] **Stage 5**: Next.js App Router editorial UI (Discovery, Education, Creative Studio, Development, Automation, Mastery, Assistant).
- [ ] **Stage 6**: Auth.js + RBAC, Marketplace submissions & moderation, Community, Admin console & observability.
- [ ] **Stage 7**: Full test suites (unit, integration, security, evals, E2E), production build, deployment docs.
