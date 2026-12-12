# Claude Atlas — System Architecture

## Overview
**Claude Atlas** is an independent educational ecosystem, community marketplace, and GenAI discovery platform built as a polyglot monorepo:

```
┌────────────────────────────────────────────────────────────────────┐
│  Next.js App Router (apps/web :3000)                               │
│  • Editorial Light UI (Ivory / Terracotta / Charcoal, Motion)      │
│  • Auth.js v5 + RBAC (member, contributor, moderator, admin)       │
│  • Drizzle ORM BFF & REST API Route Handlers (/api/*)              │
└───────────┬──────────────────────┬───────────────────────┬─────────┘
            │                      │                       │
            ▼                      ▼                       ▼
┌────────────────────┐  ┌─────────────────────┐  ┌───────────────────┐
│ PostgreSQL +       │  │ Sanity CMS          │  │ FastAPI GenAI     │
│ pgvector (5432)    │  │ (apps/sanity)       │  │ (services/genai   │
│ • 32 domain tables │  │ • Editorial docs    │  │  :8000)           │
│ • HNSW vectors     │  │ • Courses & guides  │  │ • LangChain/Graph │
│ • GIN FTS tsvector │  │ • GROQ delivery     │  │ • LangSmith       │
└───────────┬────────┘  └─────────────────────┘  │ • Guardrails/Cost │
            ▲                                    └─────────┬─────────┘
            │                                              ▲
┌───────────┴────────┐  ┌─────────────────────┐            │
│ Redis + Worker     │  │ Claude Atlas MCP    │  ┌─────────┴─────────┐
│ (6379 / worker)    │  │ (services/mcp :8001)│  │ Standalone A2A    │
│ • Rate limit       │  │ • 6 read-only tools │  │ (services/a2a     │
│ • Semantic cache   │  │ • READ ONLY SQL     │  │  :8002)           │
│ • Idempotent jobs  │  └─────────────────────┘  │ • AgentCard       │
└────────────────────┘                           │ • JSON-RPC/REST   │
                                                 └───────────────────┘
```

## Key Architectural Principles
1. **Single Editorial Source of Truth**: Sanity CMS stores rich tutorial/course/workflow bodies; PostgreSQL stores only relational metadata (`tutorials_metadata`) and derived RAG chunks (`knowledge_documents` + `document_chunks`).
2. **No Auto-Publishing of AI Discoveries**: The 7-node LangGraph discovery pipeline (`DiscoveryAgent -> ResearchAgent -> ClassificationAgent -> VerificationAgent -> ContentPreparationAgent -> ReviewCoordinator -> KnowledgeIndexingAgent`) halts at `interrupt()` in `ReviewCoordinator` until an authorized human reviewer approves or rejects the candidate.
3. **Deterministic Hard Guardrails**: SSRF IP/DNS blocking, secret redaction, RBAC permissions, rate limits, and internal bearer auth run in Python/TypeScript code—never delegated solely to LLM prompts.
4. **Protocol Separation (LangGraph vs. MCP vs. A2A)**: Internal stateful orchestration uses LangGraph; model-to-catalog tool access uses the read-only MCP server (`services/mcp`); external autonomous agent interoperability uses the official `a2a-sdk` server (`services/a2a`).
