# ARCHITECTURE_DECISIONS.md

Architectural Decision Records (ADRs) for **Claude Atlas**.

---

## ADR-001: Polyglot Monorepo (Next.js App Router + Python FastAPI)
- **Context**: Claude Atlas needs an editorial SSR web platform with Auth.js + Drizzle ORM, alongside deep GenAI workflows (LangChain, LangGraph, LangSmith, MCP, A2A, pgvector RAG).
- **Decision**: Keep Next.js App Router (`apps/web`) for UI, SSR, Auth.js, and relational BFF routes; isolate all LLM orchestration, embeddings, RAG, and LangGraph state machines inside a dedicated Python FastAPI service (`services/genai`), plus standalone `services/mcp` and `services/a2a`.
- **Alternatives Considered**:
  1. Pure TypeScript (`langchainjs` inside Next.js API routes) — rejected because Python has first-class LangGraph checkpointing, `a2a-sdk`, `mcp` server ergonomics, and cleaner long-running worker separation.
  2. Pure Python (FastAPI + Jinja/HTMX) — rejected because rich interactive editorial UI, React Motion, shadcn/ui, and Auth.js SSR ergonomics are substantially stronger in Next.js App Router.
- **Trade-offs**: Adds cross-service HTTP boundaries and internal service token verification, mitigated by typed Pydantic/Zod contracts and Docker Compose orchestration.

## ADR-002: Split Source of Truth (PostgreSQL vs. Sanity CMS)
- **Context**: The platform hosts both operational relational data (users, RBAC, tools, reviews, progress, audit logs, vector chunks) and long-form editorial content (tutorials, courses, creative studio guides).
- **Decision**: Sanity CMS owns editorial document bodies and media. PostgreSQL stores only normalized `tutorials_metadata` (referencing Sanity `sanity_document_id` and `slug`) alongside operational tables and `document_chunks` for RAG.
- **Alternatives Considered**: Storing markdown blobs in PostgreSQL — rejected because non-developer editors lose structured CMS workflows, versioning, and media pipelines, and duplicating full editorial bodies in Postgres violates single-source-of-truth rules.
- **Trade-offs**: Requires webhook/sync job to refresh `tutorials_metadata` and RAG `document_chunks` when Sanity documents publish.

## ADR-003: Distinct Internal LangGraph Orchestration vs. External A2A Protocol
- **Context**: Multi-agent discovery pipelines need tight state persistence and human-in-the-loop interrupts, whereas external agents need standardized discovery and task exchange.
- **Decision**: Use LangGraph with PostgreSQL checkpointing for internal multi-agent workflows (`services/genai`), and expose an independent A2A server (`services/a2a`) implementing the official A2A specification (`AgentCard` + JSON-RPC/HTTP tasks).
- **Trade-offs**: Clear protocol boundary prevents tight coupling of internal graph state to external callers.
