# LEARNING_PROGRESS.md

Tracks the project owner's technical progression through building **Claude Atlas**.

## Current Status
All 7 implementation stages are built and locally verified (TypeScript, ESLint, Vitest, Next.js production build, FastAPI GenAI/Guardrails/RAG/LangGraph/Eval pytest, MCP server pytest, A2A server pytest, and Ruff lint). Live external service verification against running PostgreSQL/Redis/Anthropic/OpenAI/LangSmith/Sanity is explicitly tracked in `KNOWN_LIMITATIONS.md`.

## Completed Modules
- [x] **Stage 1**: Monorepo structure, Docker Compose topology, environment contract (`.env.example`), CI blueprint, and teaching baseline.
- [x] **Stage 2**: Normalized 32-table PostgreSQL + `pgvector` schema (`drizzle-orm`), SQL migration with HNSW + GIN indexes, idempotent seed script, Sanity CMS editorial studio & GROQ client (`4/4` schema tests passing).
- [x] **Stage 3**: Python FastAPI GenAI service — hard/soft guardrails, cost optimization, hybrid pgvector+FTS RRF RAG, LangGraph multi-agent discovery with mandatory `interrupt()` human approval, reproducible evals, Redis worker (`14/14` pytest passing, `ruff` 0 errors).
- [x] **Stage 4**: Read-only Claude Atlas MCP server (`mcp` v2 `MCPServer` with 6 read-only tools) and standalone A2A interoperable agent (`a2a-sdk` v1.4 `AgentCard` + JSON-RPC `SendMessage` + REST dispatcher).
- [x] **Stage 5**: Next.js App Router editorial UI (light warm ivory/terracotta/charcoal design, Motion animations, Discovery, Side-by-side Compare, Education + Sanity integration, Creative Studio, Development, Automation, Mastery + Token/Cache Simulator, RAG Assistant).
- [x] **Stage 6**: Auth.js v5 + RBAC, Marketplace submissions & moderation queue, Community profiles/discussions/reporting, User Dashboard, and Admin Governance/Observability Console.
- [x] **Stage 7**: Automated verification suites (`tsc`, `eslint`, `vitest`, `next build`, `pytest`, `ruff`), Playwright E2E spec, `docs/ARCHITECTURE.md`, and `docs/DEPLOYMENT.md`.
