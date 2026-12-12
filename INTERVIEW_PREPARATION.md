# INTERVIEW_PREPARATION.md

Curated system-design and implementation interview questions grounded in **Claude Atlas**.

## Stage 1 Questions
1. **Q: Why separate the Next.js web tier from the Python FastAPI GenAI tier instead of calling LLMs directly from Next.js Route Handlers?**
   **A:** Serverless/Node route handlers are poorly suited for stateful LangGraph checkpoints, long-running multi-agent discovery pipelines, and Python-native ML/MCP/A2A SDKs. Separating them lets each tier scale independently, keeps AI budgets/guardrails centralized in FastAPI, and enforces a clear internal API contract.
2. **Q: Why avoid duplicating Sanity editorial bodies in PostgreSQL?**
   **A:** Dual sources of truth inevitably drift. Sanity manages rich editorial workflows, drafts, and media; PostgreSQL stores only relational metadata (`tutorials_metadata`) and derived search/RAG chunks (`knowledge_documents` / `document_chunks`) keyed by Sanity document ID and version hash.
