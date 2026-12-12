from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.security.guardrails import GuardrailViolation
from app.sources.connectors import (
    ExternalResourceCandidate,
    fetch_anthropic_cookbooks,
    fetch_github_org_repos,
    parse_robots_disallows,
)
from app.sources.pipeline import deduplicate_candidates, sync_external_source, validate_candidates


def test_parse_robots_disallows_respects_wildcard_rules():
    robots = """
    User-agent: *
    Disallow: /api/
    Disallow: /search-corpus.json
    Disallow: /certificates/
    """
    disallows = parse_robots_disallows(robots)
    assert "/api/" in disallows
    assert "/search-corpus.json" in disallows
    assert "/certificates/" in disallows


def test_deduplicate_candidates_merges_cross_source_duplicates_preferring_official():
    community = ExternalResourceCandidate(
        slug="cm-plugin-context7",
        name="context7",
        tool_type="plugin",
        category_slug="plugins-connectors",
        tagline="Community duplicate",
        description="Community listing",
        official_url="https://claudemarket.ai/plugins/context7",
        source_base_url="https://claudemarket.ai/",
        source_name="ClaudeMarket.ai",
        is_official=False,
    )
    official = ExternalResourceCandidate(
        slug="plugin-context7",
        name="context7",
        tool_type="plugin",
        category_slug="plugins-connectors",
        tagline="Official plugin",
        description="Official Anthropic plugin listing",
        official_url="https://github.com/anthropics/claude-plugins-official/tree/main/external_plugins/context7",
        source_base_url="https://github.com/anthropics/claude-plugins-official",
        source_name="GitHub: anthropics/claude-plugins-official",
        is_official=True,
    )
    unique, dups = deduplicate_candidates([community, official])
    assert dups == 1
    assert len(unique) == 1
    assert unique[0].is_official is True


def test_sync_external_source_blocks_ssrf_and_parses_permitted_api():
    with pytest.raises(GuardrailViolation):
        sync_external_source("http://169.254.169.254/latest/meta-data/", persist_to_db=False)

    class FakeResp:
        def __init__(self, status_code: int, payload: dict):
            self.status_code = status_code
            self._payload = payload

        def raise_for_status(self):
            if self.status_code >= 400:
                raise RuntimeError("HTTP error")

        def json(self):
            return self._payload

    class FakeClient:
        def get(self, url, params=None):
            return FakeResp(
                200,
                {
                    "pagination": {"totalCount": 20729, "totalPages": 10},
                    "servers": [
                        {
                            "id": "1",
                            "qualifiedName": "brave",
                            "displayName": "Brave Search",
                            "description": "Search with Brave API",
                            "homepage": "https://smithery.ai/server/brave",
                        }
                    ],
                },
            )

    summary = sync_external_source(
        "https://smithery.ai/",
        client=FakeClient(),  # type: ignore[arg-type]
        persist_to_db=False,
    )
    assert summary.access_status == "partial"
    assert summary.total_available_estimate == 20729
    assert summary.discovered_count == 2
    assert summary.imported_count == 1
    assert summary.duplicate_count == 1
    assert len(summary.inaccessible_sections) == 1


def test_source_sync_endpoints_require_internal_auth():
    client = TestClient(app)
    assert client.post("/v1/sources/sync", json={"base_url": "https://smithery.ai/"}).status_code == 401
    assert client.post("/v1/sources/verify-links", json={"limit": 10}).status_code == 401


def test_ssrf_guarded_client_blocks_redirect_to_internal_address():
    """An allowed public URL must not be able to redirect into metadata/internal hosts."""
    import httpx

    from app.security.guardrails import ssrf_guarded_client

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.host == "93.184.215.14":
            return httpx.Response(302, headers={"Location": "https://169.254.169.254/latest/meta-data/"})
        return httpx.Response(200, text="internal secret")

    client = ssrf_guarded_client(timeout=2.0)
    client._transport = httpx.MockTransport(handler)
    with pytest.raises(GuardrailViolation):
        client.get("https://93.184.215.14/start")
    client.close()


def test_ssrf_guarded_client_blocks_plain_http_redirect():
    import httpx

    from app.security.guardrails import ssrf_guarded_client

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(301, headers={"Location": "http://93.184.215.14/insecure"})

    client = ssrf_guarded_client(timeout=2.0)
    client._transport = httpx.MockTransport(handler)
    with pytest.raises(GuardrailViolation):
        client.get("https://93.184.215.14/start")
    client.close()


def test_validate_candidates_rejects_plain_http_or_empty_metadata():
    good = ExternalResourceCandidate(
        slug="valid-sdk",
        name="anthropic-sdk-python",
        tool_type="sdk",
        category_slug="genai-engineering",
        tagline="Official Anthropic Python SDK",
        description="Official Python library for Anthropic Claude Messages API.",
        official_url="https://github.com/anthropics/anthropic-sdk-python",
        source_base_url="https://github.com/anthropics",
        source_name="GitHub Org: anthropics",
        is_official=True,
        license_spdx="MIT",
        origin_kind="official_anthropic",
    )
    bad = ExternalResourceCandidate(
        slug="bad-sdk",
        name="broken",
        tool_type="sdk",
        category_slug="genai-engineering",
        tagline="Insecure",
        description="Insecure http URL",
        official_url="http://example.com/bad",
        source_base_url="https://github.com/anthropics",
        source_name="GitHub Org: anthropics",
        is_official=False,
    )
    valid, rejected = validate_candidates([good, bad])
    assert rejected == 1
    assert len(valid) == 1


def test_fetch_github_org_repos_extracts_license_stars_and_quota():
    class FakeResp:
        status_code = 200
        headers = {"x-ratelimit-remaining": "58"}

        def raise_for_status(self):
            pass

        def json(self):
            return [
                {
                    "name": "anthropic-sdk-python",
                    "full_name": "anthropics/anthropic-sdk-python",
                    "description": "The official Python library for the Anthropic API",
                    "html_url": "https://github.com/anthropics/anthropic-sdk-python",
                    "homepage": "https://docs.anthropic.com",
                    "license": {"spdx_id": "MIT"},
                    "stargazers_count": 2500,
                    "topics": ["claude", "sdk"],
                    "language": "Python",
                    "fork": False,
                },
                {
                    "name": "forked-demo",
                    "fork": True,
                },
            ]

    class FakeClient:
        def get(self, url, params=None):
            return FakeResp()

    out = fetch_github_org_repos(
        FakeClient(),  # type: ignore[arg-type]
        "anthropics",
        is_official=True,
        default_origin_kind="official_anthropic",
    )
    assert len(out.items) == 1
    assert out.items[0].tool_type == "sdk"
    assert out.items[0].license_spdx == "MIT"
    assert out.items[0].popularity_score == 2500
    assert out.api_quota_note == "GitHub REST API x-ratelimit-remaining=58"


def test_fetch_anthropic_cookbooks_parses_official_notebooks():
    class FakeResp:
        text = """
        # Claude Cookbooks
        - [Prompt Caching Guide](skills/caching.ipynb)
        - [Tool Use Agent Loop](tool_use/agent.ipynb)
        - [External Unrelated](https://example.com/skip)
        """

        def raise_for_status(self):
            pass

    class FakeClient:
        def get(self, _url):
            return FakeResp()

    out = fetch_anthropic_cookbooks(FakeClient())  # type: ignore[arg-type]
    assert len(out.items) == 2
    assert out.items[0].tool_type == "template"
    assert out.items[0].origin_kind == "official_anthropic"
    assert out.items[0].license_spdx == "MIT"


def test_github_homepage_and_readme_website_extraction():
    from app.sources.website_extractor import (
        extract_website_from_github_homepage,
        extract_website_from_manifest,
        extract_website_from_readme,
    )

    # Priority 1: GitHub homepage metadata
    site, ev = extract_website_from_github_homepage(
        "https://modelcontextprotocol.io",
        repo_url="https://github.com/modelcontextprotocol/python-sdk",
    )
    assert site == "https://modelcontextprotocol.io"
    assert ev == "github_homepage"

    # Reject GitHub repo URL masquerading as homepage
    bad_site, _ = extract_website_from_github_homepage(
        "https://github.com/ahujasid/blender-mcp",
        repo_url="https://github.com/ahujasid/blender-mcp",
    )
    assert bad_site is None

    # Priority 2: Clearly labelled README website link
    readme = """
    # Blender MCP
    [![License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/ahujasid/blender-mcp/blob/main/LICENSE)
    [Sponsor on BuyMeACoffee](https://buymeacoffee.com/demo)
    [Twitter](https://x.com/example)
    [Official Website](https://blender-mcp.com)
    """
    site2, ev2 = extract_website_from_readme(
        readme, repo_url="https://github.com/ahujasid/blender-mcp"
    )
    assert site2 == "https://blender-mcp.com"
    assert ev2 == "readme_labelled_link"

    # Untrusted README links (badge / social / mirror / docs-only) must never become website_url
    untrusted_readme = """
    [![Build](https://img.shields.io/badge/build-passing-green)](https://shields.io/demo)
    [Website](https://x.com/blender_community)
    [Official Website](https://github.com/ahujasid/blender-mcp)
    [Homepage](https://docs.example.org/mcp)
    """
    none_site, _ = extract_website_from_readme(
        untrusted_readme, repo_url="https://github.com/ahujasid/blender-mcp"
    )
    assert none_site is None

    # Priority 3: package.json manifest homepage
    m_site, m_ev = extract_website_from_manifest(
        '{"name": "demo-mcp", "homepage": "https://demo-mcp.dev"}',
        "package.json",
        repo_url="https://github.com/org/demo-mcp",
    )
    assert m_site == "https://demo-mcp.dev"
    assert m_ev == "manifest:package.json"


def test_deduplicate_candidates_merges_subsequent_website_without_losing_repo_or_official_flags():
    first_repo_only = ExternalResourceCandidate(
        slug="cm-mcp-blender-mcp",
        name="blender-mcp",
        tool_type="mcp",
        category_slug="mcp-servers",
        tagline="Blender MCP integration",
        description="Connects Claude to Blender via MCP.",
        official_url="https://github.com/ahujasid/blender-mcp",
        repo_url="https://github.com/ahujasid/blender-mcp",
        website_url=None,
        docs_url=None,
        source_base_url="https://claudemarket.ai/",
        source_name="ClaudeMarket.ai",
        is_official=False,
        origin_kind="open_source",
        popularity_score=100,
    )
    second_with_website = ExternalResourceCandidate(
        slug="smithery-blender-mcp",
        name="blender-mcp",
        tool_type="mcp",
        category_slug="mcp-servers",
        tagline="Blender MCP server",
        description="Connects Claude to Blender via MCP.",
        official_url="https://smithery.ai/server/blender-mcp",
        repo_url="https://github.com/ahujasid/blender-mcp",
        website_url="https://blender-mcp.example.org",
        docs_url="https://docs.blender-mcp.example.org",
        source_base_url="https://smithery.ai/",
        source_name="Smithery MCP Registry",
        is_official=False,
        origin_kind="community",
        popularity_score=250,
    )

    unique, dups = deduplicate_candidates([first_repo_only, second_with_website])
    assert dups == 1
    assert len(unique) == 1
    merged = unique[0]
    assert merged.is_official is False
    assert merged.repo_url == "https://github.com/ahujasid/blender-mcp"
    assert merged.website_url == "https://blender-mcp.example.org"
    assert merged.docs_url == "https://docs.blender-mcp.example.org"
    assert merged.popularity_score == 250

    # Idempotent when merged again
    unique2, dups2 = deduplicate_candidates(unique)
    assert dups2 == 0
    assert unique2[0].website_url == "https://blender-mcp.example.org"


def test_deduplicate_candidates_never_merges_distinct_tools_sharing_org_or_monorepo():
    srv_a = ExternalResourceCandidate(
        slug="mcp-official-filesystem",
        name="MCP Server: Filesystem",
        tool_type="mcp",
        category_slug="mcp-servers",
        tagline="Filesystem MCP server",
        description="Official filesystem MCP server.",
        official_url="https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem",
        repo_url="https://github.com/modelcontextprotocol/servers",
        source_base_url="https://github.com/modelcontextprotocol/servers",
        source_name="GitHub: modelcontextprotocol/servers",
        is_official=True,
    )
    srv_b = ExternalResourceCandidate(
        slug="mcp-official-git",
        name="MCP Server: Git",
        tool_type="mcp",
        category_slug="mcp-servers",
        tagline="Git MCP server",
        description="Official Git MCP server.",
        official_url="https://github.com/modelcontextprotocol/servers/tree/main/src/git",
        repo_url="https://github.com/modelcontextprotocol/servers",
        source_base_url="https://github.com/modelcontextprotocol/servers",
        source_name="GitHub: modelcontextprotocol/servers",
        is_official=True,
    )
    unique, dups = deduplicate_candidates([srv_a, srv_b])
    assert dups == 0
    assert len(unique) == 2
