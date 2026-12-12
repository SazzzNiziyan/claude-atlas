# INTERVIEW_PREPARATION.md

Curated system-design and implementation interview questions grounded in **Claude Atlas**.

## Stage 1–2 Questions
1. **Q: Why separate the Next.js web tier from the Python FastAPI GenAI tier?**
   **A:** Serverless/Node route handlers are poorly suited for stateful LangGraph checkpoints, long-running multi-agent discovery pipelines, and Python-native ML/MCP/A2A SDKs. Separating them lets each tier scale independently and centralizes AI budgets/guardrails in FastAPI.
2. **Q: Why avoid duplicating Sanity editorial bodies in PostgreSQL?**
   **A:** Dual sources of truth drift. Sanity owns rich editorial bodies; PostgreSQL stores relational `tutorials_metadata` (`sanity_document_id`) and derived `document_chunks` for hybrid RAG.
3. **Q: How does `document_chunks` support hybrid search inside a single PostgreSQL table?**
   **A:** Each row stores `embedding vector(1536)` (HNSW cosine index) and a generated `tsvector` `search_vector` (GIN index), enabling Reciprocal Rank Fusion (RRF) across semantic and lexical hits.

## Stage 3–4 Questions
4. **Q: How do you guarantee an AI discovery pipeline cannot auto-publish unverified tools?**
   **A:** The LangGraph `ReviewCoordinator` node persists a `pending` row to `review_queues` and calls `interrupt(...)` *before* `KnowledgeIndexingAgent`. Publication only runs when an authorized `moderator`/`admin` resumes the checkpointed `thread_id` with `Command(resume={"decision": "approved"})`.
5. **Q: What is the difference between internal LangGraph agent edges, MCP, and A2A?**
   **A:** LangGraph orchestrates internal stateful workflows (`DiscoveryState` transitions). MCP standardizes read-only model-to-tool/resource access (`search_tools`, `get_tutorial`). A2A (`/.well-known/agent-card.json` + JSON-RPC `SendMessage`) enables independent autonomous agents across separate services/organizations to discover skills and exchange tasks.

## Stage 5–7 Questions
6. **Q: How do you combine SSR editorial performance with strict RBAC and honest offline/error handling?**
   **A:** Public routes render SSR catalog views (falling back to the verified reference catalog if PostgreSQL is offline during build/preview) while every mutation (`/api/bookmarks`, `/api/reviews`, `/api/submissions`, `/api/admin/*`) strictly validates Auth.js JWT sessions, RBAC permissions (`hasPermission`), and Zod schemas, and `/api/assistant` surfaces explicit HTTP 503 `SERVICE_NOT_CONFIGURED` errors when live LLM credentials are missing instead of fabricating AI replies.
