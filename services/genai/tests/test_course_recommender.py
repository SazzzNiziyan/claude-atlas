from app.graphs.course_graph import build_course_recommendation_graph


def test_course_recommender_beginner_ai_agent() -> None:
    graph = build_course_recommendation_graph()
    result = graph.invoke(
        {
            "query": "I am a beginner and want to build an AI agent using Claude",
            "experience_hint": None,
            "subject": "",
            "objective": "",
            "estimated_level": "",
            "candidates": [
                {
                    "id": "c1",
                    "title": "Introduction to Claude AI Agents",
                    "summary": "Build your first tool-calling Claude agent safely.",
                    "difficulty": "beginner",
                    "is_official": True,
                },
                {
                    "id": "c2",
                    "title": "Production Distributed LangGraph Clusters",
                    "summary": "Multi-region Kubernetes agent deployment.",
                    "difficulty": "advanced",
                    "is_official": False,
                },
            ],
            "evaluated_candidates": [],
            "best_match": None,
            "alternatives": [],
            "explanation": "",
        }
    )

    assert result["estimated_level"] == "beginner"
    assert result["subject"] == "AI Agents"
    assert result["best_match"] is not None
    assert result["best_match"]["id"] == "c1"
    assert len(result["alternatives"]) == 1


def test_course_recommender_empty_candidates_honest_fallback() -> None:
    graph = build_course_recommendation_graph()
    result = graph.invoke(
        {
            "query": "Teach me MCP",
            "experience_hint": "beginner",
            "subject": "",
            "objective": "",
            "estimated_level": "",
            "candidates": [],
            "evaluated_candidates": [],
            "best_match": None,
            "alternatives": [],
            "explanation": "",
        }
    )

    assert result["best_match"] is None
    assert result["alternatives"] == []
    assert "No indexed course matched" in result["explanation"]
