# TECHNICAL_CONCEPTS.md

Reference guide explaining core engineering concepts implemented in **Claude Atlas**.

1. **Hybrid Retrieval (Dense Vector + Sparse FTS)**: Combines pgvector cosine similarity (`<=>`) with PostgreSQL `tsvector`/`ts_rank_cd` lexical search via Reciprocal Rank Fusion (RRF), preventing pure-semantic drift on exact symbol/CLI names.
2. **Hard vs. Soft Guardrails**: Deterministic code-enforced boundaries (SSRF IP blocking, schema validation, RBAC, rate limits, human approval gates) vs. probabilistic/semantic checks (prompt-injection heuristics, citation grounding verification, unsupported-claim checks).
3. **Human-in-the-Loop (HITL) Checkpointing**: LangGraph persists graph state before the publication node (`interrupt_before` / `interrupt()`), allowing an admin to inspect source evidence and resume with approval or rejection days later.
4. **MCP vs. A2A**: MCP (Model Context Protocol) standardizes model-to-tool/resource access (`search_tools`, `get_tutorial`); A2A (Agent-to-Agent Protocol) standardizes autonomous agent-to-agent discovery (`/.well-known/agent.json`) and task delegation across service boundaries.
