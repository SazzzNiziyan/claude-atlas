# LEARNING_PROGRESS.md

Tracks the project owner's technical progression through building **Claude Atlas**.

## Current Stage
- **Stage 5**: Next.js App Router editorial frontend & API Route Handlers (Discovery, Comparison, Education, Creative Studio, Development, Automation, Mastery, Community, GenAI Assistant).

## Completed Modules
- [x] **Stage 1**: Monorepo structure, Docker Compose topology, environment contract (`.env.example`), CI blueprint, and teaching baseline.
- [x] **Stage 2**: Normalized 32-table PostgreSQL + `pgvector` schema (`drizzle-orm`), SQL migration with HNSW + GIN indexes, idempotent seed script, Sanity CMS editorial studio & GROQ client (`4/4` Vitest passing).
- [x] **Stage 3**: Python FastAPI GenAI service — hard/soft guardrails, cost optimization, hybrid pgvector+FTS RRF RAG, LangGraph multi-agent discovery with mandatory `interrupt()` human approval, reproducible evals, Redis worker (`14/14` pytest passing, `ruff` 0 errors).
- [x] **Stage 4**: Read-only Claude Atlas MCP server (`mcp` v2 `MCPServer` with 6 read-only tools) and standalone A2A interoperable agent (`a2a-sdk` v1.4 `AgentCard` + JSON-RPC `SendMessage` + REST dispatcher), verified with `pytest` (`1/1` MCP + `1/1` A2A passing).
- [ ] **Stage 5 (In Progress)**: Next.js App Router editorial UI, API routes, comparison, mastery calculators, and assistant interface.
- [ ] **Stage 6**: Auth.js + RBAC, Marketplace submissions & moderation, Community, Admin console & observability.
- [ ] **Stage 7**: Full test suites (unit, integration, security, evals, E2E), production build, deployment docs.
