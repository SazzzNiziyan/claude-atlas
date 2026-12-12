# INTERVIEW_PREPARATION.md

Curated system-design and implementation interview questions grounded in **Claude Atlas**.

## Stage 1 Questions
1. **Q: Why separate the Next.js web tier from the Python FastAPI GenAI tier instead of calling LLMs directly from Next.js Route Handlers?**
   **A:** Serverless/Node route handlers are poorly suited for stateful LangGraph checkpoints, long-running multi-agent discovery pipelines, and Python-native ML/MCP/A2A SDKs. Separating them lets each tier scale independently, keeps AI budgets/guardrails centralized in FastAPI, and enforces a clear internal API contract.
2. **Q: Why avoid duplicating Sanity editorial bodies in PostgreSQL?**
   **A:** Dual sources of truth inevitably drift. Sanity manages rich editorial workflows, drafts, and media; PostgreSQL stores only relational metadata (`tutorials_metadata`) and derived search/RAG chunks (`knowledge_documents` / `document_chunks`) keyed by Sanity document ID and version hash.

## Stage 2 Questions
3. **Q: How does `document_chunks` support hybrid search inside a single PostgreSQL query without an external vector database?**
   **A:** Each row stores both `embedding vector(1536)` (indexed with pgvector `hnsw (embedding vector_cosine_ops)`) and a `GENERATED ALWAYS AS (to_tsvector('english', coalesce(content, ''))) STORED` column `search_vector` (indexed with `GIN`). Queries can score dense cosine similarity and sparse lexical rank concurrently and fuse them via Reciprocal Rank Fusion (RRF).
4. **Q: How do you enforce polymorphic foreign-key integrity on `bookmarks` without losing relational constraints?**
   **A:** Use separate nullable FKs (`tool_id` and `tutorial_metadata_id`), a `CHECK` constraint enforcing mutual exclusivity (`tool_id IS NOT NULL` XOR `tutorial_metadata_id IS NOT NULL`), and partial unique indexes (`WHERE tool_id IS NOT NULL` / `WHERE tutorial_metadata_id IS NOT NULL`).
