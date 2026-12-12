# IMPLEMENTATION_LOG.md

Chronological engineering log of all stages built in **Claude Atlas**.

---

## Stage 1 — Monorepo & Infrastructure Foundation
**Date**: 2026-12-12 | **Commit**: `18e0ea4`
- Created `.gitignore`, `.env.example`, `docker-compose.yml`, `infra/postgres/init.sql`, `.github/workflows/ci.yml`, `package.json`, `pnpm-workspace.yaml`, and initial mentor docs.

---

## Stage 2 — PostgreSQL + pgvector Schema, Drizzle ORM & Sanity CMS
**Date**: 2026-12-12 | **Commit**: `c0f3740`
- Built 32-table PostgreSQL + `pgvector` schema, SQL migration (`0001_initial.sql`), seed script, Sanity Studio schemas, and GROQ client (`4/4` Vitest tests passing).

---

## Stage 3 — FastAPI GenAI, RAG, Guardrails & LangGraph Service
**Date**: 2026-12-12

### Files Created
- `services/genai/requirements.txt`, `services/genai/Dockerfile`, `services/genai/pyproject.toml`
- `services/genai/app/config.py`, `services/genai/app/db.py`
- `services/genai/app/security/guardrails.py` — Hard guardrails (SSRF IP/DNS blocking, secret redaction, input bounds, sliding-window rate limit, RBAC tool permission check, constant-time internal token auth) and soft guardrails (prompt-injection detection, citation grounding validation, output quality).
- `services/genai/app/cost/tracker.py` — Model tier routing (`select_model`), `tiktoken` counting, context deduplication/truncation, Anthropic ephemeral prompt-cache block builder, and Redis/in-memory semantic cache.
- `services/genai/app/rag/{chunking,embeddings,retriever,ingestion,pipeline}.py` — Heading-aware overlapping chunker, `content_hash` embedding reuse, pgvector HNSW + PostgreSQL `tsvector` RRF hybrid search, diversity reranking, and `@traceable` RAG pipeline.
- `services/genai/app/graphs/{discovery_graph,assistant_graph}.py` — Typed LangGraph state machines for `DiscoveryAgent -> ResearchAgent -> ClassificationAgent -> VerificationAgent -> ContentPreparationAgent -> ReviewCoordinator (HITL interrupt) -> KnowledgeIndexingAgent` and `UserAssistant`.
- `services/genai/app/evals/runner.py` — Reproducible evaluation suite across retrieval, citations, guardrails, HITL completion, and cost accounting.
- `services/genai/app/workers/runner.py` — Idempotent Redis queue worker with DLQ failure recovery.
- `services/genai/app/main.py` — FastAPI HTTP endpoints.
- `services/genai/tests/*.py` — 14/14 pytest tests passing, `ruff check` 0 errors.
