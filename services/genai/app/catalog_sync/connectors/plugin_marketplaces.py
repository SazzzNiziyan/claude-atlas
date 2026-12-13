"""Claude Code plugin marketplaces discovered on public GitHub.

Phase 1 (discovery): GitHub code search for `.claude-plugin/marketplace.json`,
partitioned by file size so each query stays under the 1,000-result API cap;
forked repositories are skipped. Progress is checkpointed per partition/page.

Phase 2 (parse): each manifest is fetched from raw.githubusercontent.com and
every entry in its `plugins` array becomes one plugin record. A plugin listed in
several marketplaces (same plugin source) is stored once with extra provenance.
"""
from __future__ import annotations

import hashlib
import json
import logging
import posixpath
import re
import time
from concurrent.futures import ThreadPoolExecutor
from typing import Any

from app.catalog_sync.base import SyncContext
from app.catalog_sync.http import FetchError
from app.catalog_sync.records import PLATFORM_OWNERS, CatalogRecord, Evidence, https_or_none

logger = logging.getLogger("claude_atlas.catalog_sync.plugins")

SEARCH = "https://api.github.com/search/code"
QUERY = "filename:marketplace.json path:.claude-plugin"
MAX_SIZE = 400_000
FETCH_WORKERS = 4
PARSE_CHUNK = 40
SAFE_NAME = re.compile(r"^[A-Za-z0-9_.-]+$")


SEARCH_INTERVAL = 6.5  # GitHub allows 10 code-search requests per minute.
_last_search = [0.0]


def _search(ctx: SyncContext, lo: int, hi: int, page: int) -> dict[str, Any]:
    wait = _last_search[0] + SEARCH_INTERVAL - time.monotonic()
    if wait > 0:
        time.sleep(wait)
    _last_search[0] = time.monotonic()
    r = ctx.client.get(
        SEARCH,
        params={"q": f"{QUERY} size:{lo}..{hi}", "per_page": 100, "page": page},
        github_auth=True,
    )
    if r.status_code == 422:
        return {"total_count": 0, "items": []}
    if r.status_code != 200:
        raise FetchError(SEARCH, f"HTTP {r.status_code}", r.status_code)
    return r.json()


def discover(ctx: SyncContext) -> list[dict[str, str]]:
    cp = ctx.checkpoint
    found: dict[str, dict[str, str]] = cp.get("found", {})
    queue: list[list[int]] = cp.get("queue") or [[0, MAX_SIZE]]
    forks_skipped = int(cp.get("forks_skipped", 0))
    capped_partitions = int(cp.get("capped_partitions", 0))
    while queue:
        lo, hi, *rest = queue[0]
        page = rest[0] if rest else 1
        data = _search(ctx, lo, hi, page)
        total = int(data.get("total_count") or 0)
        if page == 1 and total > 1000 and hi > lo:
            mid = (lo + hi) // 2
            queue = [[lo, mid], [mid + 1, hi], *queue[1:]]
            ctx.save_checkpoint({**cp, "phase": "discover", "found": found, "queue": queue,
                                 "forks_skipped": forks_skipped, "capped_partitions": capped_partitions})
            continue
        if page == 1 and total > 1000:
            capped_partitions += 1  # single byte size with >1000 files: only first 1000 reachable
        for item in data.get("items") or []:
            repo = item.get("repository") or {}
            if repo.get("fork"):
                forks_skipped += 1
                continue
            full = repo.get("full_name")
            path = item.get("path")
            if full and path:
                found[f"{full}|{path}".lower()] = {"repo": full, "path": path, "branch": "HEAD"}
        last_page = min(10, (min(total, 1000) + 99) // 100)
        if page < last_page:
            queue[0] = [lo, hi, page + 1]
        else:
            queue.pop(0)
        ctx.save_checkpoint({**cp, "phase": "discover", "found": found, "queue": queue,
                             "forks_skipped": forks_skipped, "capped_partitions": capped_partitions})
        if ctx.max_items is not None and len(found) >= ctx.max_items:
            ctx.partial = True
            ctx.notes["discovery_stopped_at_max_items"] = ctx.max_items
            break
    ctx.notes.update({"forks_skipped": forks_skipped, "marketplace_files": len(found)})
    if capped_partitions:
        ctx.gaps.append(f"{capped_partitions} code-search size buckets exceeded GitHub's 1,000-result cap.")
    return sorted(found.values(), key=lambda x: (x["repo"].lower(), x["path"]))


def _source_key(owner_repo: str, manifest_path: str, source: Any) -> tuple[str, str | None]:
    """Stable identity of a plugin's code, used for cross-marketplace dedupe."""
    base_dir = posixpath.dirname(posixpath.dirname(manifest_path))  # repo root of the .claude-plugin dir
    if isinstance(source, str):
        rel = posixpath.normpath(posixpath.join(base_dir or ".", source))
        return f"{owner_repo}/{rel}".lower().rstrip("/."), f"https://github.com/{owner_repo}"
    if isinstance(source, dict):
        kind = source.get("source")
        if kind == "github" and isinstance(source.get("repo"), str):
            path = (source.get("path") or "").strip("/")
            return f"{source['repo']}/{path}".lower().rstrip("/"), f"https://github.com/{source['repo']}".lower()
        url = source.get("url") or source.get("repo")
        if isinstance(url, str):
            clean = re.sub(r"\.git$", "", url.strip().lower())
            sub = (source.get("path") or "").strip("/")
            gh = https_or_none(clean if clean.startswith("http") else None)
            return f"{clean}/{sub}".rstrip("/"), gh
    return f"{owner_repo}/{json.dumps(source, sort_keys=True)}".lower(), f"https://github.com/{owner_repo}"


def parse_manifest(owner_repo: str, path: str, manifest: Any) -> tuple[list[CatalogRecord], str | None]:
    if not isinstance(manifest, dict) or not isinstance(manifest.get("plugins"), list):
        return [], "manifest_without_plugins"
    mkt_name = manifest.get("name") if isinstance(manifest.get("name"), str) else None
    owner = owner_repo.split("/")[0]
    official = owner.lower() in PLATFORM_OWNERS
    mkt_owner = manifest.get("owner") if isinstance(manifest.get("owner"), dict) else {}
    records: list[CatalogRecord] = []
    for entry in manifest["plugins"]:
        if not isinstance(entry, dict) or not isinstance(entry.get("name"), str) or "source" not in entry:
            continue
        name = entry["name"].strip()
        if not name:
            continue
        src_key, src_repo = _source_key(owner_repo, path, entry["source"])
        author = entry.get("author") if isinstance(entry.get("author"), dict) else {}
        components = {k: entry[k] for k in ("commands", "agents", "hooks", "mcpServers", "skills", "lspServers") if k in entry}
        desc = entry.get("description") if isinstance(entry.get("description"), str) else ""
        keywords = [k for k in (entry.get("keywords") or entry.get("tags") or []) if isinstance(k, str)]
        category = entry.get("category") if isinstance(entry.get("category"), str) else None
        evidence = [Evidence(
            "marketplace_manifest",
            f"Listed in the '{mkt_name or owner_repo}' marketplace manifest ({owner_repo}/{path}).",
            f"https://github.com/{owner_repo}/blob/HEAD/{path}",
        )]
        if official:
            evidence.append(Evidence("platform_owner", f"Marketplace repository is owned by '{owner}' (Anthropic)."))
        records.append(CatalogRecord(
            tool_type="plugin",
            canonical_key=f"plugin:{src_key}:{name}".lower(),
            name=name,
            description=desc.strip(),
            official_url=f"https://github.com/{owner_repo}/blob/HEAD/{path}",
            external_id=name,
            repo_url=src_repo or f"https://github.com/{owner_repo}".lower(),
            website_url=https_or_none(entry.get("homepage")),
            publisher_name=(author.get("name") if isinstance(author.get("name"), str) else None)
            or (mkt_owner.get("name") if isinstance(mkt_owner.get("name"), str) else None) or owner,
            publisher_url=https_or_none(author.get("url")) or f"https://github.com/{owner}",
            publisher_avatar_url=f"https://github.com/{owner}.png",
            license_spdx=entry.get("license") if isinstance(entry.get("license"), str) else None,
            install_command=(
                f"/plugin marketplace add {owner_repo}\n/plugin install {name}@{mkt_name}" if mkt_name
                and SAFE_NAME.match(name) and SAFE_NAME.match(mkt_name) else None
            ),
            tags=["plugin", *([category] if category else []), *keywords[:8]],
            verification="official" if official else "community",
            evidence=evidence,
            source_metadata={
                "source": "github_plugin_marketplace",
                "marketplace": mkt_name,
                "marketplace_repo": owner_repo,
                "manifest_path": path,
                "plugin_source": entry["source"] if isinstance(entry["source"], (str, dict)) else None,
                "version": entry.get("version") if isinstance(entry.get("version"), str) else None,
                "category": category,
                "components": components,
            },
            legacy_external_ids=[name],
            dedupe_key=copy_dedupe_key(name, desc),
        ))
    return records, None


def copy_dedupe_key(name: str, description: str) -> str | None:
    """Same plugin copied verbatim into another repository (not a fork): same name and
    identical, non-trivial description. Short generic blurbs never merge."""
    norm = " ".join(description.lower().split())
    if len(norm) < 40:
        return None
    return f"plugin-copy:{name.strip().lower()}:{hashlib.md5(norm.encode()).hexdigest()}"


SYMLINK_TARGET = re.compile(r"^[A-Za-z0-9_./-]{1,200}$")


def fetch_manifest(ctx: SyncContext, repo: str, branch: str, path: str) -> tuple[int, str]:
    """Fetch a manifest, following git symlinks (raw GitHub serves the link target as text)."""
    for _ in range(3):
        r = ctx.client.get(f"https://raw.githubusercontent.com/{repo}/{branch}/{path}")
        body = r.text.strip()
        if r.status_code != 200 or body.startswith("{") or not SYMLINK_TARGET.match(body):
            return r.status_code, r.text
        target = posixpath.normpath(posixpath.join(posixpath.dirname(path), body))
        if target.startswith("..") or target.startswith("/"):
            return 400, ""  # symlink escapes the repository
        path = target
    return 400, ""


def sync_plugin_marketplaces(ctx: SyncContext) -> None:
    source_id = ctx.source(
        "GitHub Claude Code plugin marketplaces", "https://github.com/search?q=path%3A.claude-plugin+marketplace.json",
        "github", "github_code_search", 3,
    )
    if ctx.checkpoint.get("phase") != "parse":
        manifests = discover(ctx)
        ctx.checkpoint = {"phase": "parse", "manifests": manifests, "index": 0, "notes": dict(ctx.notes),
                          "seen": []}
        ctx.save_checkpoint(ctx.checkpoint)
    manifests = ctx.checkpoint["manifests"]
    ctx.notes.update(ctx.checkpoint.get("notes", {}))
    seen: set[str] = set(ctx.checkpoint.get("seen", []))
    start = int(ctx.checkpoint.get("index", 0))
    ctx.estimate = None
    def fetch(m: dict[str, str]) -> tuple[dict[str, str], int, str]:
        try:
            status, text = fetch_manifest(ctx, m["repo"], m["branch"], m["path"])
            return m, status, text
        except FetchError:
            return m, -1, ""

    with ThreadPoolExecutor(max_workers=FETCH_WORKERS) as pool:
        for i in range(start, len(manifests), PARSE_CHUNK):
            chunk = manifests[i : i + PARSE_CHUNK]
            for m, status, text in pool.map(fetch, chunk):
                if status == -1:
                    ctx.counts.fail("manifest_fetch")
                    continue
                if status != 200:
                    ctx.counts.reject(f"manifest_http_{status}")
                    continue
                try:
                    manifest = json.loads(text.lstrip("\ufeff"))
                except json.JSONDecodeError:
                    ctx.counts.reject("invalid_json")
                    continue
                records, err = parse_manifest(m["repo"], m["path"], manifest)
                if err:
                    ctx.counts.reject(err)
                    continue
                fresh: list[CatalogRecord] = []
                for rec in records:
                    ctx.counts.discovered += 1
                    if rec.canonical_key in seen:
                        ctx.counts.duplicate += 1  # same plugin source listed by another marketplace
                        ctx.store.upsert_provenance_only(rec, source_id)
                        continue
                    seen.add(rec.canonical_key)
                    fresh.append(rec)
                ctx.store.upsert(fresh, source_id, ctx.counts)
            ctx.save_checkpoint({**ctx.checkpoint, "index": i + len(chunk), "seen": sorted(seen), "notes": ctx.notes})
            if (i // PARSE_CHUNK) % 20 == 0:
                logger.info("plugin manifests parsed %d/%d", i + len(chunk), len(manifests))
            if ctx.limit_reached():
                break
    ctx.notes["marketplaces_parsed"] = len(manifests)
    ctx.finish(source_id, key_prefix="plugin:" if not ctx.partial else None)
