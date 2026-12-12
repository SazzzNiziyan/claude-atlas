from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from urllib.parse import urlparse

import httpx

from app.security.guardrails import ssrf_guarded_client
from app.sources.website_extractor import (
    enrich_github_repo_website,
    extract_website_from_source_record,
)

USER_AGENT = "ClaudeAtlas-Discovery/1.0 (+https://claudeatlas.local)"


@dataclass
class ExternalResourceCandidate:
    slug: str
    name: str
    tool_type: str  # skill | plugin | mcp | connector | agent | workflow | framework | sdk | template | repository | documentation | course
    category_slug: str
    tagline: str
    description: str
    official_url: str
    source_base_url: str
    source_name: str
    is_official: bool
    website_url: str | None = None
    repo_url: str | None = None
    docs_url: str | None = None
    website_evidence: str | None = None
    pricing_model: str = "open_source"
    difficulty: str = "intermediate"
    install_command: str | None = None
    permissions_notes: str | None = None
    prerequisites: list[str] = field(default_factory=list)
    examples: list[str] = field(default_factory=list)
    surfaces: list[str] = field(default_factory=lambda: ["claude_code"])
    tags: list[str] = field(default_factory=list)
    external_id: str | None = None
    popularity_score: int = 0
    license_spdx: str | None = None
    origin_kind: str = "community"


@dataclass
class SourceFetchOutcome:
    source_name: str
    base_url: str
    source_type: str
    provider_kind: str
    is_official: bool
    access_status: str  # complete | partial | blocked | api_only
    total_available_estimate: int | None
    inaccessible_sections: list[str]
    items: list[ExternalResourceCandidate]
    api_quota_note: str | None = None
    error: str | None = None


def slugify(text: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return cleaned[:68] or "claude-resource"


def _humanize_slug(slug: str) -> str:
    return " ".join(w.capitalize() for w in slug.replace("--", " ").replace("-", " ").split())


def parse_robots_disallows(robots_text: str) -> list[str]:
    disallows: list[str] = []
    in_wildcard = False
    for raw_line in robots_text.splitlines():
        line = raw_line.split("#", 1)[0].strip()
        if not line:
            continue
        low = line.lower()
        if low.startswith("user-agent:"):
            agent = line.split(":", 1)[1].strip()
            in_wildcard = agent == "*"
        elif in_wildcard and low.startswith("disallow:"):
            path = line.split(":", 1)[1].strip()
            if path and path != "/":
                disallows.append(path)
    return list(dict.fromkeys(disallows))[:20]


def _classify_category_and_type(text: str, default_type: str = "plugin", default_cat: str = "plugins-connectors") -> tuple[str, str]:
    low = text.lower()
    if any(k in low for k in ("mcp", "model context protocol")):
        return "mcp", "mcp-servers"
    if "skill" in low:
        return "skill", "claude-skills"
    if any(k in low for k in ("agent", "subagent", "multi-agent")):
        return "agent", "autonomous-agents"
    if any(k in low for k in ("n8n", "workflow", "automation", "webhook")):
        return "workflow", "business-automation"
    if any(k in low for k in ("sdk", "api")):
        return "sdk", "genai-engineering"
    if any(k in low for k in ("design", "creative", "figma", "canva", "adobe", "video", "audio")):
        return default_type, "creative-production"
    return default_type, default_cat


def fetch_claude_plugins_official(client: httpx.Client) -> SourceFetchOutcome:
    base = "https://github.com/anthropics/claude-plugins-official"
    url = "https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/.claude-plugin/marketplace.json"
    r = client.get(url)
    r.raise_for_status()
    data = r.json()
    plugins = data.get("plugins", [])
    items: list[ExternalResourceCandidate] = []
    for p in plugins:
        name = str(p.get("name") or "").strip()
        if not name:
            continue
        desc = str(p.get("description") or f"Official Claude Code plugin: {name}").strip()
        cat_raw = str(p.get("category") or "development").lower()
        cat_slug = "plugins-connectors"
        if "security" in cat_raw or "monitoring" in cat_raw:
            cat_slug = "genai-engineering"
        elif "design" in cat_raw:
            cat_slug = "creative-production"
        elif "database" in cat_raw or "productivity" in cat_raw:
            cat_slug = "business-automation"

        src_obj = p.get("source")
        repo_url = base
        if isinstance(src_obj, dict) and src_obj.get("url"):
            repo_url = str(src_obj["url"])
        elif isinstance(src_obj, str):
            repo_url = f"{base}/tree/main/{src_obj.lstrip('./')}"

        resolved_repo = repo_url if repo_url.startswith("https://") else base
        website_url, website_evidence = extract_website_from_source_record(
            p.get("homepage") if isinstance(p.get("homepage"), str) else None,
            repo_url=resolved_repo,
            source_base_url=base,
        )
        raw_homepage = str(p.get("homepage") or "").strip()
        is_external = isinstance(src_obj, str) and "external_plugins" in src_obj
        license_raw = p.get("license")
        license_spdx = str(license_raw).strip() if isinstance(license_raw, str) and license_raw.strip() else None
        items.append(
            ExternalResourceCandidate(
                slug=slugify(f"plugin-{name}"),
                name=name,
                tool_type="plugin",
                category_slug=cat_slug,
                tagline=desc[:160],
                description=desc,
                official_url=raw_homepage if raw_homepage.startswith("https://") else resolved_repo,
                website_url=website_url,
                repo_url=resolved_repo,
                docs_url=f"{base}#readme",
                website_evidence=website_evidence,
                source_base_url=base,
                source_name="GitHub: anthropics/claude-plugins-official",
                is_official=True,
                pricing_model="open_source",
                difficulty="intermediate",
                install_command=f"/plugin install {name}@claude-plugins-official",
                permissions_notes="Verify plugin .mcp.json and hook permissions before enabling in Claude Code.",
                surfaces=["claude_code"],
                tags=["claude-code", "plugin", cat_raw] + (["partner"] if is_external else ["anthropic"]),
                external_id=name,
                popularity_score=0,
                license_spdx=license_spdx,
                origin_kind="third_party" if is_external else "official_anthropic",
            )
        )
    return SourceFetchOutcome(
        source_name="GitHub: anthropics/claude-plugins-official",
        base_url=base,
        source_type="github",
        provider_kind="github_manifest",
        is_official=True,
        access_status="complete",
        total_available_estimate=len(plugins),
        inaccessible_sections=[],
        items=items,
    )


def fetch_anthropic_skills_repo(client: httpx.Client) -> SourceFetchOutcome:
    base = "https://github.com/anthropics/skills"
    r = client.get("https://api.github.com/repos/anthropics/skills/git/trees/main?recursive=1")
    r.raise_for_status()
    paths = [
        t["path"]
        for t in r.json().get("tree", [])
        if t["path"].startswith("skills/") and t["path"].endswith("/SKILL.md")
    ]
    items: list[ExternalResourceCandidate] = []
    for p in paths:
        skill_name = p.split("/")[1]
        raw_url = f"https://raw.githubusercontent.com/anthropics/skills/main/{p}"
        desc = f"Official Anthropic reference SKILL.md bundle for {skill_name}."
        try:
            md = client.get(raw_url).text
            m = re.search(r"description:\s*(.+)", md)
            if m:
                desc = m.group(1).strip().strip("\"'")
        except Exception:
            pass
        items.append(
            ExternalResourceCandidate(
                slug=slugify(f"skill-{skill_name}"),
                name=_humanize_slug(skill_name),
                tool_type="skill",
                category_slug="claude-skills",
                tagline=desc[:160],
                description=desc,
                official_url=f"{base}/tree/main/skills/{skill_name}",
                repo_url=base,
                docs_url=raw_url,
                source_base_url=base,
                source_name="GitHub: anthropics/skills",
                is_official=True,
                pricing_model="open_source",
                difficulty="beginner",
                install_command=f"git clone {base}.git && cp -r skills/skills/{skill_name} ~/.claude/skills/",
                permissions_notes="Instructional SKILL.md; review bundled scripts before executing.",
                surfaces=["claude_code", "claude_desktop"],
                tags=["skill", "anthropic", "claude-code"],
                external_id=skill_name,
                popularity_score=0,
                origin_kind="official_anthropic",
            )
        )
    return SourceFetchOutcome(
        source_name="GitHub: anthropics/skills",
        base_url=base,
        source_type="github",
        provider_kind="github_repo",
        is_official=True,
        access_status="complete",
        total_available_estimate=len(paths),
        inaccessible_sections=[],
        items=items,
        api_quota_note=f"GitHub REST API x-ratelimit-remaining={r.headers.get('x-ratelimit-remaining', 'unknown')}",
    )


def fetch_mcp_official_servers(client: httpx.Client) -> SourceFetchOutcome:
    base = "https://github.com/modelcontextprotocol/servers"
    r = client.get("https://api.github.com/repos/modelcontextprotocol/servers/contents/src")
    r.raise_for_status()
    dirs = [row for row in r.json() if row.get("type") == "dir"]
    items: list[ExternalResourceCandidate] = []
    for d in dirs:
        name = str(d["name"])
        items.append(
            ExternalResourceCandidate(
                slug=slugify(f"mcp-official-{name}"),
                name=f"MCP Server: {_humanize_slug(name)}",
                tool_type="mcp",
                category_slug="mcp-servers",
                tagline=f"Official Model Context Protocol reference server for {name}.",
                description=f"Official reference implementation from modelcontextprotocol/servers (src/{name}) demonstrating MCP tools, resources, and schema validation.",
                official_url=str(d.get("html_url") or base),
                repo_url=base,
                docs_url="https://modelcontextprotocol.io/examples",
                source_base_url=base,
                source_name="GitHub: modelcontextprotocol/servers",
                is_official=True,
                pricing_model="open_source",
                difficulty="intermediate",
                install_command=f"npx -y @modelcontextprotocol/server-{name}",
                permissions_notes="Scope paths/credentials strictly; prefer read-only modes when inspecting data.",
                surfaces=["claude_desktop", "claude_code", "mcp_client"],
                tags=["mcp", "official", name],
                external_id=name,
                popularity_score=0,
                origin_kind="open_source",
            )
        )
    return SourceFetchOutcome(
        source_name="GitHub: modelcontextprotocol/servers",
        base_url=base,
        source_type="github",
        provider_kind="github_repo",
        is_official=True,
        access_status="complete",
        total_available_estimate=len(dirs),
        inaccessible_sections=[],
        items=items,
        api_quota_note=f"GitHub REST API x-ratelimit-remaining={r.headers.get('x-ratelimit-remaining', 'unknown')}",
    )


def fetch_github_org_repos(
    client: httpx.Client,
    org: str,
    *,
    is_official: bool = True,
    default_origin_kind: str = "official_anthropic",
    fetch_readme_websites: bool = True,
) -> SourceFetchOutcome:
    base = f"https://github.com/{org}"
    r = client.get(f"https://api.github.com/orgs/{org}/repos", params={"per_page": 100, "type": "public", "sort": "stars"})
    r.raise_for_status()
    repos = r.json()
    items: list[ExternalResourceCandidate] = []
    for repo in repos:
        if repo.get("fork"):
            continue
        name = str(repo.get("name") or "").strip()
        if not name:
            continue
        desc = str(repo.get("description") or f"Public open-source repository {org}/{name}.").strip()
        html_url = str(repo.get("html_url") or f"{base}/{name}")
        homepage_raw = str(repo.get("homepage") or "").strip()
        docs_url = f"{html_url}#readme"
        website_url, website_evidence = enrich_github_repo_website(
            client,
            repo_url=html_url,
            homepage_raw=homepage_raw,
            docs_url=docs_url,
            fetch_remote_files=fetch_readme_websites,
        )
        lic = repo.get("license") or {}
        spdx = lic.get("spdx_id") if isinstance(lic, dict) else None
        license_spdx = str(spdx) if spdx and spdx != "NOASSERTION" else None
        stars = int(repo.get("stargazers_count") or 0)
        low = f"{name} {desc}".lower()

        if "sdk" in name.lower():
            t_type, cat = "sdk", "genai-engineering"
        elif "course" in name.lower():
            t_type, cat = "course", "learning-paths"
        elif "template" in low or "starter" in low or "quickstart" in low:
            t_type, cat = "template", "genai-engineering"
        elif "inspector" in name.lower() or "framework" in low or "agent-sdk" in name.lower():
            t_type, cat = "framework", "autonomous-agents"
        elif "mcp" in low or org == "modelcontextprotocol":
            t_type, cat = "mcp", "mcp-servers"
        else:
            t_type, cat = "repository", "genai-engineering"

        topics = [str(tp) for tp in (repo.get("topics") or [])[:5]]
        lang = str(repo.get("language") or "").strip()
        if lang and lang.lower() not in topics:
            topics.append(lang.lower())

        items.append(
            ExternalResourceCandidate(
                slug=slugify(f"gh-{org}-{name}"),
                name=f"{org}/{name}",
                tool_type=t_type,
                category_slug=cat,
                tagline=desc[:160],
                description=desc,
                official_url=website_url or html_url,
                website_url=website_url,
                repo_url=html_url,
                docs_url=docs_url,
                website_evidence=website_evidence,
                source_base_url=base,
                source_name=f"GitHub Org: {org}",
                is_official=is_official,
                pricing_model="open_source",
                difficulty="intermediate",
                surfaces=["claude_code", "api", "mcp_client"] if "mcp" in low else ["claude_code", "api"],
                tags=topics or [org, t_type],
                external_id=str(repo.get("full_name") or f"{org}/{name}"),
                popularity_score=stars,
                license_spdx=license_spdx,
                origin_kind=default_origin_kind,
            )
        )

    rem = r.headers.get("x-ratelimit-remaining", "unknown")
    return SourceFetchOutcome(
        source_name=f"GitHub Org: {org}",
        base_url=base,
        source_type="github",
        provider_kind="github_org_api",
        is_official=is_official,
        access_status="complete" if len(repos) < 100 else "partial",
        total_available_estimate=len(repos),
        inaccessible_sections=["Forked repositories excluded to keep canonical original projects"] if len(items) < len(repos) else [],
        items=items,
        api_quota_note=f"GitHub REST API x-ratelimit-remaining={rem}",
    )


def fetch_academy_courses(client: httpx.Client) -> SourceFetchOutcome:
    base = "https://academy.claude.com/"
    robots_r = client.get("https://academy.claude.com/robots.txt")
    disallows = parse_robots_disallows(robots_r.text) if robots_r.status_code == 200 else []
    sm = client.get("https://academy.claude.com/sitemap.xml")
    sm.raise_for_status()
    locs = [el.text for el in ET.fromstring(sm.text).iter() if el.tag.endswith("loc") and el.text]
    course_urls = sorted(set(u for u in locs if re.match(r"^https://academy\.claude\.com/courses/[^/]+$", u)))

    items: list[ExternalResourceCandidate] = []
    for u in course_urls:
        c_slug = u.rsplit("/", 1)[-1]
        title = _humanize_slug(c_slug).replace("Ai ", "AI ").replace("Mcp", "MCP").replace("Sdlc", "SDLC").replace("Api", "API")
        diff = "beginner"
        if any(k in c_slug for k in ("advanced", "evals", "enterprise", "bedrock", "vertex", "sdlc")):
            diff = "advanced"
        elif any(k in c_slug for k in ("in-action", "api", "subagents", "skills", "teams", "model-context-protocol")):
            diff = "intermediate"
        items.append(
            ExternalResourceCandidate(
                slug=slugify(f"academy-{c_slug}"),
                name=f"Claude Academy: {title}",
                tool_type="course",
                category_slug="learning-paths",
                tagline=f"Official Anthropic Academy course covering {title}.",
                description=f"Official educational course hosted on Claude Academy ({u}). Includes interactive lessons, structured concepts, and official Anthropic guidance.",
                official_url=u,
                docs_url=u,
                source_base_url=base,
                source_name="Claude Academy",
                is_official=True,
                pricing_model="free",
                difficulty=diff,
                prerequisites=["Claude account for interactive enrollment on academy.claude.com"],
                surfaces=["claude_web", "claude_code", "api"],
                tags=["academy", "course", "anthropic"],
                external_id=c_slug,
                popularity_score=0,
                origin_kind="educational",
            )
        )
    return SourceFetchOutcome(
        source_name="Claude Academy",
        base_url=base,
        source_type="docs",
        provider_kind="sitemap_xml",
        is_official=True,
        access_status="partial",
        total_available_estimate=len(course_urls),
        inaccessible_sections=disallows or ["/api/", "/search-corpus.json", "/certificates/", "/dashboard"],
        items=items,
    )


def fetch_claude_marketplace(client: httpx.Client) -> SourceFetchOutcome:
    base = "https://claude.com/marketplace"
    r = client.get(base)
    r.raise_for_status()
    links = sorted(set(re.findall(r'href="(/marketplace/(?:connectors|agents-products)/[^"?]+)"', r.text)))
    items: list[ExternalResourceCandidate] = []
    for path in links:
        parts = [p for p in path.split("/") if p]
        if len(parts) < 3:
            continue
        section, item_slug = parts[1], parts[2]
        t_type = "connector" if section == "connectors" else "agent"
        cat_slug = "plugins-connectors" if section == "connectors" else "autonomous-agents"
        name = _humanize_slug(item_slug)
        full_url = f"https://claude.com{path}"
        items.append(
            ExternalResourceCandidate(
                slug=slugify(f"claude-{section}-{item_slug}"),
                name=f"{name} ({'Connector' if t_type == 'connector' else 'Agent Product'})",
                tool_type=t_type,
                category_slug=cat_slug,
                tagline=f"Official Claude Marketplace {t_type} integration for {name}.",
                description=f"Listed in the official Anthropic Claude Marketplace ({full_url}). Inherits user-scoped permissions when connected to Claude.",
                official_url=full_url,
                docs_url=full_url,
                source_base_url=base,
                source_name="Claude Official Marketplace",
                is_official=True,
                pricing_model="freemium",
                difficulty="beginner",
                permissions_notes="Inherits user OAuth/workspace permissions inside Claude.",
                surfaces=["claude_web", "claude_desktop", "claude_code"],
                tags=["claude-marketplace", t_type, item_slug],
                external_id=path,
                popularity_score=0,
                origin_kind="third_party" if section == "connectors" else "official_anthropic",
            )
        )
    return SourceFetchOutcome(
        source_name="Claude Official Marketplace",
        base_url=base,
        source_type="registry",
        provider_kind="sitemap_xml",
        is_official=True,
        access_status="partial",
        total_available_estimate=len(links),
        inaccessible_sections=["In-app authenticated Claude Customize > Discover directory"],
        items=items,
    )


def fetch_docs_anthropic_llms(client: httpx.Client, limit: int = 400) -> SourceFetchOutcome:
    base = "https://docs.anthropic.com/"
    r = client.get("https://docs.anthropic.com/llms.txt")
    r.raise_for_status()
    links = re.findall(r"\[([^\]]+)\]\((https://[^\s)]+)\)", r.text)
    seen: set[str] = set()
    items: list[ExternalResourceCandidate] = []
    for title, url in links:
        clean_url = url.removesuffix(".md")
        if clean_url in seen or "platform.claude.com/docs/en/" not in clean_url:
            continue
        seen.add(clean_url)
        slug_part = clean_url.split("/docs/en/")[-1]
        items.append(
            ExternalResourceCandidate(
                slug=slugify(f"anthropic-doc-{slug_part}"),
                name=f"Anthropic Docs: {title.strip()}",
                tool_type="documentation",
                category_slug="genai-engineering",
                tagline=f"Official Anthropic Platform documentation for {title.strip()}.",
                description=f"Official technical documentation indexed via docs.anthropic.com/llms.txt ({clean_url}).",
                official_url=clean_url,
                docs_url=clean_url,
                source_base_url=base,
                source_name="Anthropic Platform Documentation",
                is_official=True,
                pricing_model="free",
                difficulty="intermediate",
                surfaces=["api", "claude_code"],
                tags=["documentation", "anthropic", "api"],
                external_id=slug_part,
                popularity_score=0,
                origin_kind="official_anthropic",
            )
        )
        if len(items) >= limit:
            break
    return SourceFetchOutcome(
        source_name="Anthropic Platform Documentation",
        base_url=base,
        source_type="docs",
        provider_kind="llms_txt",
        is_official=True,
        access_status="partial" if len(seen) < len(links) else "complete",
        total_available_estimate=len(links),
        inaccessible_sections=["Console authenticated pages (platform.claude.com console)"],
        items=items,
    )


def fetch_claude_code_docs(client: httpx.Client, limit: int = 250) -> SourceFetchOutcome:
    base = "https://code.claude.com/docs/en/"
    r = client.get("https://code.claude.com/docs/sitemap.xml")
    r.raise_for_status()
    locs = [el.text for el in ET.fromstring(r.text).iter() if el.tag.endswith("loc") and el.text]
    en_urls = [u for u in locs if "/docs/en/" in u]
    items: list[ExternalResourceCandidate] = []
    for u in en_urls[:limit]:
        slug_part = u.split("/docs/en/")[-1].strip("/")
        title = _humanize_slug(slug_part.replace("/", " - "))
        items.append(
            ExternalResourceCandidate(
                slug=slugify(f"claude-code-doc-{slug_part}"),
                name=f"Claude Code Docs: {title}",
                tool_type="documentation",
                category_slug="genai-engineering",
                tagline=f"Official Claude Code documentation guide for {title}.",
                description=f"Official Claude Code technical reference ({u}).",
                official_url=u,
                docs_url=u,
                source_base_url=base,
                source_name="Claude Code Official Docs",
                is_official=True,
                pricing_model="free",
                difficulty="beginner" if "quickstart" in slug_part or "overview" in slug_part else "intermediate",
                surfaces=["claude_code"],
                tags=["claude-code", "documentation"],
                external_id=slug_part,
                popularity_score=0,
                origin_kind="official_anthropic",
            )
        )
    return SourceFetchOutcome(
        source_name="Claude Code Official Docs",
        base_url=base,
        source_type="docs",
        provider_kind="sitemap_xml",
        is_official=True,
        access_status="partial" if len(en_urls) > limit else "complete",
        total_available_estimate=len(en_urls),
        inaccessible_sections=["Non-English localized doc duplicates excluded by /docs/en/ filter"],
        items=items,
    )


def fetch_claudemarket_api(client: httpx.Client, per_type_limit: int = 100) -> SourceFetchOutcome:
    base = "https://claudemarket.ai/"
    items: list[ExternalResourceCandidate] = []
    total_est = 0

    for ep, t_type, cat in [
        ("/api/plugins", "plugin", "plugins-connectors"),
        ("/api/skills", "skill", "claude-skills"),
        ("/api/mcp", "mcp", "mcp-servers"),
    ]:
        r = client.get(f"https://claudemarket.ai{ep}", params={"limit": per_type_limit, "offset": 0})
        if r.status_code != 200:
            continue
        data = r.json()
        total_est += int(data.get("total") or 0)
        for row in data.get("results", []):
            name = str(row.get("name") or row.get("title") or "").strip()
            slug_raw = str(row.get("slug") or row.get("repo") or name)
            if not name:
                continue
            desc = str(row.get("description") or row.get("summary") or f"Community {t_type} listed on claudemarket.ai").strip()
            repo_url = (
                f"https://github.com/{row['owner']}/{row['repo']}"
                if row.get("owner") and row.get("repo")
                else None
            )
            listing_url = f"https://claudemarket.ai/{t_type}s/{slug_raw}"
            website_raw = row.get("website") or row.get("homepage") or row.get("homepage_url")
            website_url, website_evidence = extract_website_from_source_record(
                str(website_raw) if website_raw else None,
                repo_url=repo_url,
                source_base_url=base,
            )
            url = website_url or repo_url or listing_url
            stars = int(row.get("stars") or row.get("stargazers_count") or 0)
            lic = row.get("license")
            license_spdx = str(lic).strip() if isinstance(lic, str) and lic.strip() else None
            items.append(
                ExternalResourceCandidate(
                    slug=slugify(f"cm-{t_type}-{slug_raw}"),
                    name=name,
                    tool_type=t_type,
                    category_slug=cat,
                    tagline=desc[:160],
                    description=desc,
                    official_url=url,
                    website_url=website_url,
                    repo_url=repo_url,
                    website_evidence=website_evidence,
                    source_base_url=base,
                    source_name="ClaudeMarket.ai",
                    is_official=False,
                    pricing_model="open_source",
                    surfaces=["claude_code", "claude_desktop"],
                    tags=["community", t_type, "claudemarket"],
                    external_id=slug_raw,
                    popularity_score=stars,
                    license_spdx=license_spdx,
                    origin_kind="open_source" if repo_url else "community",
                )
            )
    return SourceFetchOutcome(
        source_name="ClaudeMarket.ai",
        base_url=base,
        source_type="registry",
        provider_kind="json_api",
        is_official=False,
        access_status="partial",
        total_available_estimate=total_est or len(items),
        inaccessible_sections=["Non-allowlisted /api/* endpoints per robots.txt; paginated slice imported"],
        items=items,
    )


def fetch_smithery_registry(client: httpx.Client, page_size: int = 50, pages: int = 1) -> SourceFetchOutcome:
    base = "https://smithery.ai/"
    items: list[ExternalResourceCandidate] = []
    total_count = 0
    total_pages = 10

    for page_num in range(1, max(1, pages) + 1):
        r = client.get("https://registry.smithery.ai/servers", params={"pageSize": page_size, "page": page_num})
        r.raise_for_status()
        data = r.json()
        pag = data.get("pagination", {})
        total_count = int(pag.get("totalCount") or total_count)
        total_pages = int(pag.get("totalPages") or total_pages)
        servers = data.get("servers", [])
        if not servers:
            break
        for srv in servers:
            qname = str(srv.get("qualifiedName") or srv.get("id") or "")
            name = str(srv.get("displayName") or qname).strip()
            if not name:
                continue
            desc = str(srv.get("description") or f"MCP server {name} registered on Smithery.").strip()
            homepage_raw = str(srv.get("homepage") or "").strip()
            listing_url = f"https://smithery.ai/server/{qname}"
            repo_raw = str(srv.get("repository") or srv.get("repoUrl") or "").strip()
            repo_url = (
                repo_raw
                if repo_raw.startswith("https://") and ("github.com/" in repo_raw or "gitlab.com/" in repo_raw)
                else (homepage_raw if ("github.com/" in homepage_raw or "gitlab.com/" in homepage_raw) else None)
            )
            website_url, website_evidence = extract_website_from_source_record(
                homepage_raw or None,
                repo_url=repo_url,
                source_base_url=base,
            )
            use_count = int(srv.get("useCount") or 0)
            items.append(
                ExternalResourceCandidate(
                    slug=slugify(f"smithery-{qname}"),
                    name=name,
                    tool_type="mcp",
                    category_slug="mcp-servers",
                    tagline=desc[:160],
                    description=desc,
                    official_url=homepage_raw if homepage_raw.startswith("https://") else listing_url,
                    website_url=website_url,
                    repo_url=repo_url,
                    website_evidence=website_evidence,
                    source_base_url=base,
                    source_name="Smithery MCP Registry",
                    is_official=False,
                    pricing_model="open_source",
                    surfaces=["claude_desktop", "claude_code", "mcp_client"],
                    tags=["mcp", "smithery", "community"],
                    external_id=qname,
                    popularity_score=use_count,
                    origin_kind="community",
                )
            )
        if page_num >= total_pages:
            break
    return SourceFetchOutcome(
        source_name="Smithery MCP Registry",
        base_url=base,
        source_type="registry",
        provider_kind="json_api",
        is_official=False,
        access_status="partial",
        total_available_estimate=total_count,
        inaccessible_sections=[f"Public registry endpoint exposes {total_pages} pages unauthenticated (~{total_count} total listed)"],
        items=items,
    )


def fetch_sitemap_directory(client: httpx.Client, base: str, name: str, sitemap_url: str, limit: int = 100) -> SourceFetchOutcome:
    r = client.get(sitemap_url)
    r.raise_for_status()
    locs = [el.text for el in ET.fromstring(r.text).iter() if el.tag.endswith("loc") and el.text]
    relevant = [u for u in locs if "/skills/" in u or "/mcp/" in u or "/server/" in u]
    items: list[ExternalResourceCandidate] = []
    for u in relevant[:limit]:
        slug_part = urlparse(u).path.strip("/").split("/")[-1]
        t_type, cat = _classify_category_and_type(u, "skill" if "/skills/" in u else "mcp", "claude-skills" if "/skills/" in u else "mcp-servers")
        items.append(
            ExternalResourceCandidate(
                slug=slugify(f"{urlparse(base).hostname}-{slug_part}"),
                name=_humanize_slug(slug_part),
                tool_type=t_type,
                category_slug=cat,
                tagline=f"Community {t_type} listed in {name}: {_humanize_slug(slug_part)}.",
                description=f"Indexed from {name} public sitemap ({u}).",
                official_url=u,
                source_base_url=base,
                source_name=name,
                is_official=False,
                pricing_model="open_source",
                surfaces=["claude_code", "claude_desktop"],
                tags=["community", t_type],
                external_id=slug_part,
                popularity_score=0,
                origin_kind="community",
            )
        )
    return SourceFetchOutcome(
        source_name=name,
        base_url=base,
        source_type="registry",
        provider_kind="sitemap_xml",
        is_official=False,
        access_status="partial" if len(relevant) > limit else "complete",
        total_available_estimate=len(relevant),
        inaccessible_sections=["Paginated HTML detail pages fetched selectively to respect rate limits"],
        items=items,
    )


def fetch_anthropic_cookbooks(client: httpx.Client, limit: int = 80) -> SourceFetchOutcome:
    """Index official Anthropic Cookbook examples from raw GitHub README markdown (zero API quota)."""
    base = "https://github.com/anthropics/claude-cookbooks"
    r = client.get("https://raw.githubusercontent.com/anthropics/claude-cookbooks/main/README.md")
    r.raise_for_status()
    links = re.findall(r"\[([^\]]+)\]\(([^)\s]+)\)", r.text)
    seen: set[str] = set()
    items: list[ExternalResourceCandidate] = []
    for title, href in links:
        if href.startswith("#"):
            continue
        url = (
            href
            if href.startswith("https://")
            else f"https://github.com/anthropics/claude-cookbooks/blob/main/{href.lstrip('./')}"
        )
        if not url.startswith("https://"):
            continue
        if "github.com/anthropics/" not in url and "platform.claude.com" not in url and "anthropic.com" not in url:
            continue
        if url in seen:
            continue
        seen.add(url)
        clean_title = re.sub(r"\s+", " ", title).strip(" `*")
        if len(clean_title) < 4:
            continue
        lower = f"{clean_title} {url}".lower()
        t_type = "template" if ".ipynb" in lower else "documentation"
        cat = "automation-workflows" if "agent" in lower or "tool" in lower else "genai-engineering"
        items.append(
            ExternalResourceCandidate(
                slug=slugify(f"cookbook-{clean_title}"),
                name=f"Cookbook: {clean_title[:90]}",
                tool_type=t_type,
                category_slug=cat,
                tagline=f"Official Anthropic Cookbook guide for {clean_title[:110]}.",
                description=f"Practical official Anthropic Cookbook notebook & implementation example ({url}).",
                official_url=url,
                repo_url=base,
                docs_url=url,
                source_base_url=base,
                source_name="GitHub: anthropics/claude-cookbooks",
                is_official=True,
                pricing_model="open_source",
                difficulty="intermediate",
                surfaces=["api", "claude_code"],
                tags=["cookbook", "anthropic", "examples"],
                external_id=slugify(clean_title),
                popularity_score=0,
                license_spdx="MIT",
                origin_kind="official_anthropic",
            )
        )
        if len(items) >= limit:
            break
    return SourceFetchOutcome(
        source_name="GitHub: anthropics/claude-cookbooks",
        base_url=base,
        source_type="github",
        provider_kind="github_readme",
        is_official=True,
        access_status="partial" if len(items) >= limit else "complete",
        total_available_estimate=max(len(items), len(seen)),
        inaccessible_sections=[],
        items=items,
    )


def run_connector_for_source(base_url: str, client: httpx.Client | None = None) -> SourceFetchOutcome:
    """Dispatch permitted discovery connector matching source base_url."""
    url = base_url.strip().rstrip("/")
    own_client = client is None
    c = client or ssrf_guarded_client(timeout=15.0, headers={"User-Agent": USER_AGENT})
    try:
        if "anthropics/claude-cookbooks" in url or "anthropic-cookbook" in url:
            return fetch_anthropic_cookbooks(c)
        if "anthropics/claude-plugins-official" in url:
            return fetch_claude_plugins_official(c)
        if "anthropics/skills" in url:
            return fetch_anthropic_skills_repo(c)
        if "modelcontextprotocol/servers" in url:
            return fetch_mcp_official_servers(c)
        if url in ("https://github.com/anthropics", "https://github.com/modelcontextprotocol"):
            org = url.rsplit("/", 1)[-1]
            return fetch_github_org_repos(
                c,
                org,
                is_official=True,
                default_origin_kind="official_anthropic" if org == "anthropics" else "open_source",
            )
        if "academy.claude.com" in url:
            return fetch_academy_courses(c)
        if "claude.com/marketplace" in url:
            return fetch_claude_marketplace(c)
        if "docs.anthropic.com" in url:
            return fetch_docs_anthropic_llms(c)
        if "code.claude.com" in url:
            return fetch_claude_code_docs(c)
        if "claudemarket.ai" in url:
            return fetch_claudemarket_api(c)
        if "smithery.ai" in url:
            return fetch_smithery_registry(c, pages=2)
        if "claude-marketplace.com" in url:
            return fetch_sitemap_directory(c, "https://claude-marketplace.com/", "Claude-Marketplace.com", "https://claude-marketplace.com/sitemap.xml")
        if "mcp.so" in url:
            return fetch_sitemap_directory(c, "https://mcp.so/", "MCP.so Directory", "https://mcp.so/sitemap.xml?section=skills")
        # Generic sitemap fallback for admin-added external websites
        return fetch_sitemap_directory(c, url, urlparse(url).hostname or url, f"{url}/sitemap.xml")
    finally:
        if own_client:
            c.close()
