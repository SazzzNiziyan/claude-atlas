from __future__ import annotations

import hashlib
import time
from collections.abc import Callable
from typing import Any, Literal, TypedDict
from urllib.parse import urlparse

import httpx
from langgraph.checkpoint.memory import MemorySaver
from langgraph.checkpoint.postgres import PostgresSaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import Command, interrupt
from langsmith import traceable
from psycopg_pool import ConnectionPool

from app.config import get_settings
from app.cost.tracker import select_model
from app.db import get_db_connection
from app.security.guardrails import (
    GuardrailViolation,
    detect_prompt_injection,
    redact_secrets,
    validate_safe_external_url,
)


class DiscoveryState(TypedDict, total=False):
    run_id: str
    thread_id: str
    query: str
    candidate_url: str
    triggered_by_id: str | None
    status: str
    retries: int
    raw_metadata: dict[str, Any]
    research_evidence: dict[str, Any]
    classification: dict[str, Any]
    verification: dict[str, Any]
    is_duplicate: bool
    duplicate_reason: str | None
    prepared_listing: dict[str, Any]
    guardrail_report: dict[str, Any]
    human_decision: dict[str, Any]
    published_tool_slug: str | None
    indexed_document_id: str | None
    execution_trace: list[dict[str, Any]]
    error: str | None


def _slugify(value: str) -> str:
    cleaned = "".join(ch.lower() if ch.isalnum() else "-" for ch in value)
    parts = [p for p in cleaned.split("-") if p]
    return "-".join(parts)[:64] or "discovered-tool"


def _log_agent_step(
    state: DiscoveryState,
    agent_name: str,
    step_name: str,
    status: str,
    latency_ms: int,
    output_summary: dict[str, Any] | None = None,
    error_message: str | None = None,
) -> list[dict[str, Any]]:
    trace = list(state.get("execution_trace") or [])
    entry = {
        "agent_name": agent_name,
        "step_name": step_name,
        "status": status,
        "latency_ms": latency_ms,
        "output_summary": output_summary or {},
        "error_message": error_message,
    }
    trace.append(entry)
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO agent_executions (
                        run_id, thread_id, agent_name, graph_name, step_name,
                        status, output_summary, latency_ms, error_message, completed_at
                    )
                    VALUES (%s, %s, %s, 'discovery_pipeline', %s, %s, %s::jsonb, %s, %s, now())
                    """,
                    (
                        state.get("run_id"),
                        state.get("thread_id", "unknown"),
                        agent_name,
                        step_name,
                        status,
                        __import__("json").dumps(output_summary or {}),
                        latency_ms,
                        error_message,
                    ),
                )
            conn.commit()
    except Exception:
        pass
    return trace


def build_discovery_graph(
    checkpointer: Any | None = None,
    fetcher_fn: Callable[[str], dict[str, Any]] | None = None,
    duplicate_checker_fn: Callable[[str, str], tuple[bool, str | None]] | None = None,
    publisher_fn: Callable[[DiscoveryState], tuple[str, str | None]] | None = None,
):
    """
    Build the stateful LangGraph discovery pipeline with 7 specialized agents:
    Discovery -> Research -> Classification -> Verification ->
    Content Preparation (w/ Duplicate Detection) -> Review Coordinator (Guardrails + HITL interrupt) ->
    Knowledge Indexing & Publication.
    """

    @traceable(name="DiscoveryAgent", run_type="chain")
    def discovery_agent(state: DiscoveryState) -> DiscoveryState:
        t0 = time.perf_counter()
        url = state.get("candidate_url", "").strip()
        try:
            safe_url = validate_safe_external_url(url, resolve_dns=fetcher_fn is None)
        except GuardrailViolation as exc:
            ms = int((time.perf_counter() - t0) * 1000)
            return {
                "status": "failed",
                "error": f"SSRF/URL guardrail blocked candidate URL: {exc.message}",
                "execution_trace": _log_agent_step(
                    state, "DiscoveryAgent", "discovery", "blocked", ms, error_message=exc.message
                ),
            }

        last_err: str | None = None
        raw: dict[str, Any] = {}
        for _attempt in range(2):
            try:
                if fetcher_fn is not None:
                    raw = fetcher_fn(safe_url)
                else:
                    with httpx.Client(timeout=8.0, follow_redirects=False) as client:
                        resp = client.get(safe_url, headers={"Accept": "application/json, text/html"})
                        resp.raise_for_status()
                        content_type = resp.headers.get("content-type", "")
                        if "json" in content_type:
                            raw = resp.json()
                        else:
                            raw = {
                                "url": safe_url,
                                "status_code": resp.status_code,
                                "body_excerpt": resp.text[:4000],
                            }
                last_err = None
                break
            except Exception as exc:
                last_err = str(exc)

        ms = int((time.perf_counter() - t0) * 1000)
        if last_err:
            return {
                "status": "failed",
                "error": f"Discovery fetch failed after retries: {last_err}",
                "execution_trace": _log_agent_step(
                    state, "DiscoveryAgent", "discovery", "failed", ms, error_message=last_err
                ),
            }

        return {
            "candidate_url": safe_url,
            "status": "researched_pending",
            "raw_metadata": raw,
            "execution_trace": _log_agent_step(
                state, "DiscoveryAgent", "discovery", "completed", ms, {"url": safe_url}
            ),
        }

    @traceable(name="ResearchAgent", run_type="chain")
    def research_agent(state: DiscoveryState) -> DiscoveryState:
        t0 = time.perf_counter()
        raw = state.get("raw_metadata") or {}
        url = state.get("candidate_url", "")
        parsed = urlparse(url)
        title = str(raw.get("name") or raw.get("title") or state.get("query") or parsed.path.strip("/"))
        readme = str(raw.get("description") or raw.get("body_excerpt") or raw.get("summary") or "")
        safe_readme, _ = redact_secrets(readme)

        evidence = {
            "source_host": parsed.hostname,
            "source_url": url,
            "fetched_at_epoch": int(time.time()),
            "evidence_hash": hashlib.sha256(safe_readme.encode("utf-8")).hexdigest()[:16],
            "title_signal": title,
            "description_excerpt": safe_readme[:1200],
            "has_install_hint": any(
                kw in safe_readme.lower() for kw in ("npx", "pip install", "npm install", "docker", "mcp")
            ),
        }
        ms = int((time.perf_counter() - t0) * 1000)
        return {
            "research_evidence": evidence,
            "execution_trace": _log_agent_step(
                state, "ResearchAgent", "research", "completed", ms, {"evidence_hash": evidence["evidence_hash"]}
            ),
        }

    @traceable(name="ClassificationAgent", run_type="chain")
    def classification_agent(state: DiscoveryState) -> DiscoveryState:
        t0 = time.perf_counter()
        ev = state.get("research_evidence") or {}
        text = f"{ev.get('title_signal', '')} {ev.get('description_excerpt', '')}".lower()

        tool_type = "mcp"
        category_slug = "mcp-servers"
        if "skill" in text or "skill.md" in text:
            tool_type = "skill"
            category_slug = "claude-skills"
        elif "n8n" in text or "webhook" in text or "workflow" in text:
            tool_type = "workflow"
            category_slug = "business-automation"
        elif "agent" in text or "langgraph" in text:
            tool_type = "agent"
            category_slug = "autonomous-agents"
        elif "plugin" in text or "extension" in text:
            tool_type = "plugin"
            category_slug = "plugins-connectors"
        elif "connector" in text:
            tool_type = "connector"
            category_slug = "plugins-connectors"

        classification = {
            "tool_type": tool_type,
            "category_slug": category_slug,
            "pricing_model": "open_source",
            "model_used_for_routing": select_model("classification"),
        }
        ms = int((time.perf_counter() - t0) * 1000)
        return {
            "classification": classification,
            "execution_trace": _log_agent_step(
                state, "ClassificationAgent", "classification", "completed", ms, classification
            ),
        }

    @traceable(name="VerificationAgent", run_type="chain")
    def verification_agent(state: DiscoveryState) -> DiscoveryState:
        t0 = time.perf_counter()
        url = state.get("candidate_url", "")
        ev = state.get("research_evidence") or {}
        desc = str(ev.get("description_excerpt") or "")

        checks = {
            "https_verified": url.startswith("https://"),
            "has_title": bool(ev.get("title_signal")),
            "has_sufficient_description": len(desc.strip()) >= 20,
            "no_prompt_injection_in_readme": not detect_prompt_injection(desc).flagged,
        }
        verified = all(checks.values())
        verification = {"verified": verified, "checks": checks}
        ms = int((time.perf_counter() - t0) * 1000)
        return {
            "verification": verification,
            "status": "verified_candidate" if verified else "verification_failed",
            "execution_trace": _log_agent_step(
                state, "VerificationAgent", "verification", "completed" if verified else "rejected", ms, verification
            ),
        }

    @traceable(name="ContentPreparationAgent", run_type="chain")
    def content_preparation_agent(state: DiscoveryState) -> DiscoveryState:
        t0 = time.perf_counter()
        ev = state.get("research_evidence") or {}
        cls = state.get("classification") or {}
        title = str(ev.get("title_signal") or "Untitled Discovery")
        slug = _slugify(title)
        url = state.get("candidate_url", "")

        is_dup = False
        dup_reason: str | None = None
        if duplicate_checker_fn is not None:
            is_dup, dup_reason = duplicate_checker_fn(slug, url)
        else:
            try:
                with get_db_connection() as conn, conn.cursor() as cur:
                    cur.execute(
                        "SELECT slug FROM tools WHERE slug = %s OR official_url = %s LIMIT 1",
                        (slug, url),
                    )
                    row = cur.fetchone()
                    if row:
                        is_dup = True
                        dup_reason = f"Matches existing tool slug '{row['slug']}'"
            except Exception:
                pass

        prepared = {
            "slug": slug,
            "name": title[:120],
            "tool_type": cls.get("tool_type", "mcp"),
            "category_slug": cls.get("category_slug", "mcp-servers"),
            "tagline": str(ev.get("description_excerpt") or title)[:160],
            "description": str(ev.get("description_excerpt") or title),
            "official_url": url,
            "pricing_model": cls.get("pricing_model", "open_source"),
            "evidence_summary": f"Verified hash {ev.get('evidence_hash')} from {ev.get('source_host')}",
        }
        ms = int((time.perf_counter() - t0) * 1000)
        return {
            "is_duplicate": is_dup,
            "duplicate_reason": dup_reason,
            "prepared_listing": prepared,
            "execution_trace": _log_agent_step(
                state,
                "ContentPreparationAgent",
                "content_preparation",
                "completed",
                ms,
                {"slug": slug, "is_duplicate": is_dup},
            ),
        }

    @traceable(name="ReviewCoordinator", run_type="chain")
    def review_coordinator(state: DiscoveryState) -> DiscoveryState:
        t0 = time.perf_counter()
        prepared = state.get("prepared_listing") or {}
        ver = state.get("verification") or {}

        guardrail_report = {
            "ssrf_passed": True,
            "verification_passed": bool(ver.get("verified")),
            "duplicate_detected": bool(state.get("is_duplicate")),
            "duplicate_reason": state.get("duplicate_reason"),
            "requires_human_approval": True,
        }

        # Persist pending review queue item before pausing graph execution
        try:
            with get_db_connection() as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        INSERT INTO review_queues (
                            discovery_run_id, queue_type, candidate_title,
                            candidate_payload, evidence, guardrail_summary, status
                        )
                        VALUES (%s, 'discovery_candidate', %s, %s::jsonb, %s::jsonb, %s::jsonb, 'pending')
                        """,
                        (
                            state.get("run_id"),
                            prepared.get("name", "Discovery Candidate"),
                            __import__("json").dumps(prepared),
                            __import__("json").dumps(state.get("research_evidence") or {}),
                            __import__("json").dumps(guardrail_report),
                        ),
                    )
                    if state.get("run_id"):
                        cur.execute(
                            "UPDATE discovery_runs SET status = 'awaiting_approval', discovered_count = 1 WHERE id = %s::uuid",
                            (state["run_id"],),
                        )
                conn.commit()
        except Exception:
            pass

        ms = int((time.perf_counter() - t0) * 1000)
        trace = _log_agent_step(
            state,
            "ReviewCoordinator",
            "human_approval_gate",
            "awaiting_approval",
            ms,
            guardrail_report,
        )

        # Mandatory Human-in-the-Loop interrupt: NEVER publish automatically
        decision = interrupt(
            {
                "message": "Human approval required before publishing discovered candidate.",
                "candidate": prepared,
                "evidence": state.get("research_evidence"),
                "guardrail_report": guardrail_report,
            }
        )

        return {
            "guardrail_report": guardrail_report,
            "human_decision": decision if isinstance(decision, dict) else {"decision": str(decision)},
            "execution_trace": trace,
        }

    @traceable(name="KnowledgeIndexingAgent", run_type="chain")
    def knowledge_indexing_agent(state: DiscoveryState) -> DiscoveryState:
        t0 = time.perf_counter()
        decision = state.get("human_decision") or {}
        if decision.get("decision") != "approved":
            ms = int((time.perf_counter() - t0) * 1000)
            return {
                "status": "rejected",
                "execution_trace": _log_agent_step(
                    state, "KnowledgeIndexingAgent", "publication_skipped", "rejected", ms, decision
                ),
            }

        prepared = state.get("prepared_listing") or {}
        if publisher_fn is not None:
            slug, doc_id = publisher_fn(state)
        else:
            slug = str(prepared.get("slug") or "discovered-tool")
            doc_id = None
            try:
                with get_db_connection() as conn:
                    with conn.cursor() as cur:
                        cur.execute(
                            "SELECT id::text AS id FROM categories WHERE slug = %s LIMIT 1",
                            (prepared.get("category_slug", "mcp-servers"),),
                        )
                        cat_row = cur.fetchone()
                        if cat_row:
                            cur.execute(
                                """
                                INSERT INTO tools (
                                    slug, name, tool_type, tagline, description, category_id,
                                    official_url, pricing_model, verification_status, publication_status,
                                    evidence_summary, verified_at
                                )
                                VALUES (%s, %s, %s::tool_type, %s, %s, %s::uuid, %s, %s::pricing_model, 'verified', 'published', %s, now())
                                ON CONFLICT (slug) DO UPDATE SET
                                    verification_status = 'verified',
                                    publication_status = 'published',
                                    updated_at = now()
                                RETURNING id::text AS id
                                """,
                                (
                                    slug,
                                    prepared["name"],
                                    prepared["tool_type"],
                                    prepared["tagline"],
                                    prepared["description"],
                                    cat_row["id"],
                                    prepared["official_url"],
                                    prepared.get("pricing_model", "open_source"),
                                    prepared.get("evidence_summary"),
                                ),
                            )
                            doc_id = cur.fetchone()["id"]
                        if state.get("run_id"):
                            cur.execute(
                                "UPDATE discovery_runs SET status = 'completed', completed_at = now() WHERE id = %s::uuid",
                                (state["run_id"],),
                            )
                    conn.commit()
            except Exception as exc:
                ms = int((time.perf_counter() - t0) * 1000)
                return {
                    "status": "failed",
                    "error": str(exc),
                    "execution_trace": _log_agent_step(
                        state, "KnowledgeIndexingAgent", "publication", "failed", ms, error_message=str(exc)
                    ),
                }

        ms = int((time.perf_counter() - t0) * 1000)
        return {
            "status": "completed",
            "published_tool_slug": slug,
            "indexed_document_id": doc_id,
            "execution_trace": _log_agent_step(
                state,
                "KnowledgeIndexingAgent",
                "publication_and_indexing",
                "completed",
                ms,
                {"slug": slug, "indexed_document_id": doc_id},
            ),
        }

    def route_after_discovery(state: DiscoveryState) -> Literal["research", "__end__"]:
        return "__end__" if state.get("status") == "failed" else "research"

    def route_after_verification(state: DiscoveryState) -> Literal["prepare_content", "__end__"]:
        ver = state.get("verification") or {}
        return "prepare_content" if ver.get("verified") else "__end__"

    builder = StateGraph(DiscoveryState)
    builder.add_node("discover", discovery_agent)
    builder.add_node("research", research_agent)
    builder.add_node("classify", classification_agent)
    builder.add_node("verify", verification_agent)
    builder.add_node("prepare_content", content_preparation_agent)
    builder.add_node("review_coordinator", review_coordinator)
    builder.add_node("publish_and_index", knowledge_indexing_agent)

    builder.add_edge(START, "discover")
    builder.add_conditional_edges("discover", route_after_discovery, {"research": "research", "__end__": END})
    builder.add_edge("research", "classify")
    builder.add_edge("classify", "verify")
    builder.add_conditional_edges(
        "verify", route_after_verification, {"prepare_content": "prepare_content", "__end__": END}
    )
    builder.add_edge("prepare_content", "review_coordinator")
    builder.add_edge("review_coordinator", "publish_and_index")
    builder.add_edge("publish_and_index", END)

    return builder.compile(checkpointer=checkpointer or get_default_checkpointer())


def get_default_checkpointer() -> Any:
    """
    Use PostgreSQL LangGraph checkpointing when DATABASE_URL is reachable;
    fall back to MemorySaver only when PostgreSQL is offline.
    """
    settings = get_settings()
    try:
        pool = ConnectionPool(
            conninfo=settings.database_url,
            max_size=5,
            kwargs={"autocommit": True, "connect_timeout": 2},
            open=True,
        )
        saver = PostgresSaver(pool)
        saver.setup()
        return saver
    except Exception:
        return MemorySaver()


def resume_discovery_approval(
    graph: Any,
    thread_id: str,
    decision: Literal["approved", "rejected"],
    reviewer_id: str,
    notes: str = "",
) -> dict[str, Any]:
    """Resume an interrupted LangGraph discovery thread with explicit human approval."""
    config = {"configurable": {"thread_id": thread_id}}
    return graph.invoke(
        Command(resume={"decision": decision, "reviewer_id": reviewer_id, "notes": notes}),
        config=config,
    )
