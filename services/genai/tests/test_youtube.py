from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.graphs.assistant_graph import build_user_assistant_graph
from app.main import app
from app.rag.retriever import RetrievedChunk
from app.security.guardrails import GuardrailViolation
from app.youtube.discovery import classify_video_candidate, discover_youtube_videos
from app.youtube.providers import (
    PublicYouTubeProvider,
    YouTubeCandidate,
    YouTubeSearchCache,
    extract_youtube_video_id,
)


def test_youtube_url_validation_and_ssrf_blocking():
    assert extract_youtube_video_id("https://www.youtube.com/watch?v=6eBSHbLKuN0") == "6eBSHbLKuN0"
    assert extract_youtube_video_id("https://youtu.be/kQmXtrmQ5Zg?t=12") == "kQmXtrmQ5Zg"
    assert extract_youtube_video_id("https://www.youtube.com/embed/O9zBMb9QWlw") == "O9zBMb9QWlw"

    bad_urls = [
        "http://www.youtube.com/watch?v=6eBSHbLKuN0",
        "https://evil.example.com/watch?v=6eBSHbLKuN0",
        "https://169.254.169.254/watch?v=6eBSHbLKuN0",
        "https://www.youtube.com/watch?v=short",
    ]
    for url in bad_urls:
        with pytest.raises(GuardrailViolation):
            extract_youtube_video_id(url)


def test_video_classification_and_cached_discovery_never_auto_publishes():
    class FakeProvider:
        provider_name = "fake_youtube"
        calls = 0

        def search_videos(self, query: str, max_results: int = 8) -> list[YouTubeCandidate]:
            self.calls += 1
            return [
                YouTubeCandidate(
                    youtube_video_id="kQmXtrmQ5Zg",
                    canonical_url="https://www.youtube.com/watch?v=kQmXtrmQ5Zg",
                    title="Building Agents with Model Context Protocol Workshop",
                    description="MCP workshop with Mahesh Murag of Anthropic.",
                    thumbnail_url="https://i.ytimg.com/vi/kQmXtrmQ5Zg/hqdefault.jpg",
                    channel_id="UC_test",
                    channel_name="AI Engineer",
                    channel_url="https://www.youtube.com/@aiengineer",
                )
            ]

        def inspect_video(self, youtube_video_id: str) -> YouTubeCandidate:
            return self.search_videos(youtube_video_id)[0]

    provider = FakeProvider()
    cache = YouTubeSearchCache()

    first = discover_youtube_videos("MCP workshop", provider=provider, cache=cache, persist_to_db=False)
    assert first.cache_hit is False
    assert first.discovered_count == 1
    assert first.pending_candidates[0]["review_status"] == "pending"
    assert first.pending_candidates[0]["publication_status"] == "draft"
    assert first.pending_candidates[0]["category_slug"] == "ai-development"

    second = discover_youtube_videos("mcp workshop", provider=provider, cache=cache, persist_to_db=False)
    assert second.cache_hit is True
    assert provider.calls == 1


def test_public_youtube_provider_handles_unavailable_gracefully():
    class FakeResp:
        def __init__(self, status_code: int, payload: dict | None = None):
            self.status_code = status_code
            self._payload = payload or {}

        def json(self):
            return self._payload

    class FakeHttpClient:
        def get(self, url, params=None, timeout=8.0):
            vid_url = (params or {}).get("url", "")
            if "6eBSHbLKuN0" in vid_url:
                return FakeResp(
                    200,
                    {
                        "title": "Mastering Claude Code in 30 minutes",
                        "author_name": "Anthropic",
                        "author_url": "https://www.youtube.com/@anthropic-ai",
                        "thumbnail_url": "https://i.ytimg.com/vi/6eBSHbLKuN0/hqdefault.jpg",
                    },
                )
            if "embed_off" in vid_url:
                return FakeResp(401)
            return FakeResp(404)

    prov = PublicYouTubeProvider(client=FakeHttpClient())  # type: ignore[arg-type]
    ok = prov.inspect_video("6eBSHbLKuN0")
    assert ok.availability_status == "available"
    assert ok.embedding_allowed is True
    assert ok.official_classification == "official"

    disabled = prov.inspect_video("embed_off11")
    assert disabled.availability_status == "embed_disabled"
    assert disabled.embedding_allowed is False

    missing = prov.inspect_video("missing1234")
    assert missing.availability_status == "unavailable"
    assert missing.embedding_allowed is False


def test_assistant_includes_grounded_video_recommendations():
    sample_chunk = RetrievedChunk(
        chunk_id="chk_mcp_vid",
        document_id="doc_mcp_vid",
        title="Building Agents with Model Context Protocol",
        slug="building-agents-with-model-context-protocol",
        source_type="youtube_video",
        source_url="https://www.youtube.com/watch?v=kQmXtrmQ5Zg",
        content="Grounded metadata summary for MCP workshop covering tool schemas and resources.",
        token_count=15,
    )
    graph = build_user_assistant_graph(
        retriever_fn=lambda q: [sample_chunk],
        llm_fn=lambda s, c, q: ("Watch the Anthropic MCP workshop [chunk:chk_mcp_vid].", 80, 20, 0),
        video_recommender_fn=lambda q: [
            {
                "slug": "building-agents-with-model-context-protocol",
                "youtube_video_id": "kQmXtrmQ5Zg",
                "title": "Building Agents with Model Context Protocol - Full Workshop",
                "canonical_url": "https://www.youtube.com/watch?v=kQmXtrmQ5Zg",
                "grounding_basis": "metadata_only",
            }
        ],
    )
    out = graph.invoke({"query": "Find YouTube videos to learn MCP", "rate_limit_key": "vid-user"})
    resp = out["rag_response"]
    assert resp["intent"] == "video_learning"
    assert len(resp["video_recommendations"]) == 1
    assert resp["video_recommendations"][0]["grounding_basis"] == "metadata_only"


def test_youtube_fastapi_endpoints_require_internal_token():
    client = TestClient(app)
    res = client.post("/v1/videos/discover", json={"query": "Claude Code"})
    assert res.status_code == 401

    cls = classify_video_candidate(
        YouTubeCandidate(
            youtube_video_id="QE9i-wcDRQc",
            canonical_url="https://www.youtube.com/watch?v=QE9i-wcDRQc",
            title="One skill file for every AI agent, via MCP",
            description="n8n workflow automation",
            thumbnail_url="https://i.ytimg.com/vi/QE9i-wcDRQc/hqdefault.jpg",
            channel_id="UCiHVTkJtWSdc9N3h0nUGWLg",
            channel_name="n8n",
            channel_url="https://www.youtube.com/@n8n-io",
        )
    )
    assert cls["category_slug"] == "automation-workflows"
