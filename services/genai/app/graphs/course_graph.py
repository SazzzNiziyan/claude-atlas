from __future__ import annotations

from typing import Any, TypedDict

from langgraph.graph import END, START, StateGraph


class CourseRecommendationState(TypedDict):
    query: str
    experience_hint: str | None
    subject: str
    objective: str
    estimated_level: str
    candidates: list[dict[str, Any]]
    evaluated_candidates: list[dict[str, Any]]
    best_match: dict[str, Any] | None
    alternatives: list[dict[str, Any]]
    explanation: str


def analyze_intent_node(state: CourseRecommendationState) -> dict[str, Any]:
    q = state["query"].strip().lower()
    hint = (state.get("experience_hint") or "").strip().lower()

    level = "intermediate"
    if hint in ("beginner", "intermediate", "advanced"):
        level = hint
    elif any(k in q for k in ("zero", "beginner", "scratch", "new to", "start", "first", "basics")):
        level = "beginner"
    elif any(k in q for k in ("production", "advanced", "scale", "ci/cd", "architecture", "eval")):
        level = "advanced"

    subject = "claude ecosystem"
    for kw, label in [
        ("claude code", "Claude Code"),
        ("mcp", "Model Context Protocol (MCP)"),
        ("langgraph", "LangGraph & Stateful Agents"),
        ("rag", "RAG & Hybrid Retrieval"),
        ("agent", "AI Agents"),
        ("video", "AI Video & Creative Production"),
        ("blender", "3D & Blender MCP"),
        ("n8n", "n8n & Workflow Automation"),
        ("automate", "Workflow Automation"),
        ("prompt", "Prompt & Context Engineering"),
    ]:
        if kw in q:
            subject = label
            break

    objective = (
        "Build a working implementation"
        if any(k in q for k in ("build", "create", "develop", "automate", "generate"))
        else "Understand concepts and practical foundations"
    )
    return {"subject": subject, "objective": objective, "estimated_level": level}


def evaluate_relevance_node(state: CourseRecommendationState) -> dict[str, Any]:
    q_tokens = {t for t in state["query"].lower().split() if len(t) >= 2}
    level = state["estimated_level"]
    scored: list[dict[str, Any]] = []

    for item in state["candidates"]:
        title = str(item.get("title") or "").lower()
        summary = str(item.get("summary") or "").lower()
        diff = str(item.get("difficulty") or "intermediate").lower()
        score = 0
        for tk in q_tokens:
            if tk in title:
                score += 6
            elif tk in summary:
                score += 2
        if diff == level:
            score += 5
        elif level == "beginner" and diff == "advanced":
            score -= 3
        if item.get("isOfficial"):
            score += 2
        scored.append({**item, "_score": score})

    scored.sort(key=lambda x: x["_score"], reverse=True)
    return {"evaluated_candidates": scored}


def rank_and_explain_node(state: CourseRecommendationState) -> dict[str, Any]:
    ranked = state["evaluated_candidates"]
    best = ranked[0] if ranked else None
    alts = ranked[1:5]
    if best:
        explanation = (
            f"Recommended for {state['estimated_level']} learners focusing on "
            f"{state['subject']}: '{best.get('title')}' aligns with your goal "
            f"({state['objective'].lower()}) using verified Claude Atlas curriculum."
        )
    else:
        explanation = (
            f"No indexed course matched '{state['query']}' directly. "
            "Try exploring the Claude Code Fundamentals path or Marketly documentation."
        )
    return {
        "best_match": best,
        "alternatives": alts,
        "explanation": explanation,
    }


def build_course_recommendation_graph():
    builder = StateGraph(CourseRecommendationState)
    builder.add_node("analyze_intent", analyze_intent_node)
    builder.add_node("evaluate_relevance", evaluate_relevance_node)
    builder.add_node("rank_and_explain", rank_and_explain_node)
    builder.add_edge(START, "analyze_intent")
    builder.add_edge("analyze_intent", "evaluate_relevance")
    builder.add_edge("evaluate_relevance", "rank_and_explain")
    builder.add_edge("rank_and_explain", END)
    return builder.compile()
