"""skills.sh connector: public sitemap + public skill pages only.

robots.txt (checked at runtime) disallows /api/ and /search, so neither is used.
Each skill page carries schema.org JSON-LD (SoftwareApplication) with the skill
name, description, publisher and an InstallAction counter, which is recorded as
"skills.sh installs" with attribution.
"""
from __future__ import annotations

import json
import logging
import re
from concurrent.futures import ThreadPoolExecutor
from typing import Any
from xml.etree import ElementTree

from app.catalog_sync.base import SyncContext
from app.catalog_sync.http import FetchError
from app.catalog_sync.records import PLATFORM_OWNERS, CatalogRecord, Evidence

logger = logging.getLogger("claude_atlas.catalog_sync.skills_sh")

BASE = "https://www.skills.sh"
NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
SKILL_PATH = re.compile(r"^https://www\.skills\.sh/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.:@-]+)/?$")
JSONLD = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)
INSTALL_CMD = re.compile(r"npx skills add [A-Za-z0-9_./@:-]+(?: --skill [A-Za-z0-9_.:@-]+)?")
GITHUB_LINK = re.compile(r"https://github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)")
CHUNK = 60
WORKERS = 3


MAX_XML_BYTES = 20_000_000


def safe_xml(content: bytes) -> ElementTree.Element:
    """Parse untrusted XML: no DTDs/entities (XXE, billion laughs) and a size cap."""
    if len(content) > MAX_XML_BYTES:
        raise ValueError("sitemap too large")
    head = content[:4096].lower()
    if b"<!doctype" in head or b"<!entity" in content.lower():
        raise ValueError("sitemap contains a DTD or entity declaration")
    return ElementTree.fromstring(content)


def _sitemap_urls(ctx: SyncContext) -> list[tuple[str, str | None]]:
    index = ctx.client.get(f"{BASE}/sitemap.xml", respect_robots=True)
    root = safe_xml(index.content)
    maps = [loc.text for loc in root.findall("sm:sitemap/sm:loc", NS) if loc.text and "sitemap-skills" in loc.text]
    out: list[tuple[str, str | None]] = []
    for sm in sorted(maps):
        r = ctx.client.get(sm, respect_robots=True)
        tree = safe_xml(r.content)
        for url in tree.findall("sm:url", NS):
            loc = url.findtext("sm:loc", namespaces=NS)
            if loc:
                out.append((loc.strip(), url.findtext("sm:lastmod", namespaces=NS)))
    return out


def parse_skill_page(url: str, html: str, lastmod: str | None) -> CatalogRecord | None:
    m = SKILL_PATH.match(url)
    if not m:
        return None
    owner, repo, skill = m.group(1), m.group(2), m.group(3)
    app: dict[str, Any] | None = None
    for block in JSONLD.findall(html):
        try:
            data = json.loads(block)
        except json.JSONDecodeError:
            continue
        if isinstance(data, dict) and data.get("@type") == "SoftwareApplication":
            app = data
            break
    if app is None:
        return None
    stat = app.get("interactionStatistic") or {}
    installs = stat.get("userInteractionCount") if "InstallAction" in str(stat.get("interactionType", "")) else None
    gh = next(((o, r) for o, r in GITHUB_LINK.findall(html) if o.lower() == owner.lower()), None)
    repo_url = f"https://github.com/{gh[0]}/{gh[1].removesuffix('.git')}".lower() if gh else None
    cmd = INSTALL_CMD.search(html)
    official = owner.lower() in PLATFORM_OWNERS
    evidence = [Evidence(
        "github_repository_owner" if repo_url else "skills_sh_listing",
        f"Published from GitHub repository {owner}/{repo} (owner '{owner}')." if repo_url
        else f"Listed on skills.sh under '{owner}'; source repository link not found on the page.",
        repo_url or url,
    )]
    if official:
        evidence.append(Evidence("platform_owner", f"'{owner}' is the Anthropic/MCP platform organisation."))
    return CatalogRecord(
        tool_type="skill",
        canonical_key=f"skill:{owner}/{repo}/{skill}".lower(),
        name=str(app.get("name") or skill),
        description=str(app.get("description") or "").strip(),
        official_url=url,
        external_id=f"{owner}/{repo}/{skill}",
        repo_url=repo_url,
        publisher_name=owner,
        publisher_url=f"https://github.com/{owner}",
        publisher_avatar_url=f"https://github.com/{owner}.png" if repo_url else None,
        install_count=int(installs) if isinstance(installs, (int, float)) else None,
        install_count_source="skills.sh installs" if isinstance(installs, (int, float)) else None,
        install_command=cmd.group(0) if cmd else None,
        tags=["skill", "skills-sh"],
        verification="official" if official else ("community" if repo_url else "unverified"),
        evidence=evidence,
        source_metadata={"source": "skills_sh", "sitemap_lastmod": lastmod, "repository": f"{owner}/{repo}"},
        legacy_external_ids=[skill],
    )


def sync_skills_sh(ctx: SyncContext) -> None:
    source_id = ctx.source("skills.sh", "https://www.skills.sh", "registry", "sitemap_xml", 3)
    urls = _sitemap_urls(ctx)
    ctx.estimate = len(urls)
    start = int(ctx.checkpoint.get("index", 0))
    ctx.notes["sitemap_skill_urls"] = len(urls)

    def fetch(item: tuple[str, str | None]) -> tuple[str, str | None, str | None, str | None]:
        url, lastmod = item
        try:
            r = ctx.client.get(url, respect_robots=True)
        except FetchError as exc:
            return url, lastmod, None, f"fetch:{exc.status or 'error'}"
        if r.status_code == 404:
            return url, lastmod, None, "not_found"
        if r.status_code != 200:
            return url, lastmod, None, f"http_{r.status_code}"
        return url, lastmod, r.text, None

    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        for i in range(start, len(urls), CHUNK):
            chunk = urls[i : i + CHUNK]
            batch: list[CatalogRecord] = []
            for url, lastmod, html, err in pool.map(fetch, chunk):
                ctx.counts.discovered += 1
                if err:
                    if err == "not_found":
                        ctx.counts.reject("page_not_found")
                    else:
                        ctx.counts.fail(err)
                    continue
                rec = parse_skill_page(url, html or "", lastmod)
                if rec is None:
                    ctx.counts.reject("no_structured_data")
                    continue
                batch.append(rec)
            ctx.store.upsert(batch, source_id, ctx.counts)
            ctx.save_checkpoint({"index": i + len(chunk)})
            if ctx.limit_reached():
                break
            if (i // CHUNK) % 10 == 0:
                logger.info("skills.sh progress %d/%d", i + len(chunk), len(urls))
    if ctx.counts.failed:
        ctx.gaps.append(f"{ctx.counts.failed} skill pages failed to load after retries; re-run to retry them.")
        ctx.partial = True
    ctx.finish(source_id, key_prefix="skill:")
