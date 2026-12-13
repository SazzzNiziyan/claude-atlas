"""MCP server connectors: official MCP Registry and Smithery's public registry."""
from __future__ import annotations

import json
import logging
import re
import shlex
from typing import Any
from urllib.parse import quote

from app.catalog_sync.base import SyncContext
from app.catalog_sync.records import (
    PLATFORM_OWNERS,
    CatalogRecord,
    Evidence,
    github_owner_repo,
    https_or_none,
    normalize_repo_url,
)

logger = logging.getLogger("claude_atlas.catalog_sync.mcp")

REGISTRY = "https://registry.modelcontextprotocol.io"
OFFICIAL_META = "io.modelcontextprotocol.registry/official"


# Users copy these commands into a shell, and every segment comes from untrusted
# registry data: allow only characters that cannot change shell semantics.
SAFE_TOKEN = re.compile(r"^[A-Za-z0-9@/._:+-]{1,214}$")
SAFE_URL = re.compile(r"^https://[A-Za-z0-9.-]+(?::\d{1,5})?(?:/[A-Za-z0-9._~/%@:+-]*)?(?:\?[A-Za-z0-9._~%=&+-]*)?$")


def _install_command(server: dict[str, Any], short: str) -> str | None:
    """Derive a documented install/registration command. Never executed by Atlas."""
    short = re.sub(r"[^A-Za-z0-9._-]", "-", short)[:40].strip("-.") or "server"
    for pkg in server.get("packages") or []:
        ident = pkg.get("identifier")
        kind = (pkg.get("registryType") or pkg.get("registry_type") or "").lower()
        if not isinstance(ident, str) or not SAFE_TOKEN.match(ident) or ident.startswith("-"):
            continue
        if kind == "npm":
            return f"claude mcp add {short} -- npx -y {ident}"
        if kind == "pypi":
            return f"claude mcp add {short} -- uvx {ident}"
        if kind == "oci":
            return f"claude mcp add {short} -- docker run -i --rm {ident}"
    for remote in server.get("remotes") or []:
        url = https_or_none(remote.get("url"))
        if url and SAFE_URL.match(url):
            transport = "sse" if remote.get("type") == "sse" else "http"
            # Validated above; quoted so query separators such as '&' stay literal in a shell.
            return f"claude mcp add --transport {transport} {short} {shlex.quote(url)}"
    return None


HOSTING_KEY = "mcp-registry:hosting-namespaces"
# Vendors publish from a handful of their own GitHub organisations (observed: 2-5,
# e.g. com.microsoft -> microsoft, azure, microsoftdocs, nuget, ...); a hosting
# platform lists servers from many unrelated owners (ai.smithery: 124).
HOSTING_MIN_OWNERS = 10


def registry_record(item: dict[str, Any], hosting_namespaces: frozenset[str] | set[str] = frozenset()) -> CatalogRecord | None:
    server = item.get("server") or {}
    meta = (item.get("_meta") or {}).get(OFFICIAL_META) or {}
    name = server.get("name")
    if not name or "/" not in name:
        return None
    namespace, short = name.split("/", 1)
    repo = server.get("repository") or {}
    repo_url = https_or_none(repo.get("url"))
    subfolder = (repo.get("subfolder") or "").strip("/")

    evidence: list[Evidence] = []
    if namespace.startswith("io.github."):
        owner = namespace.removeprefix("io.github.").lower()
        verification = "official" if owner in PLATFORM_OWNERS else "community"
        evidence.append(Evidence(
            "mcp_registry_github_namespace",
            f"Namespace {namespace} is bound to GitHub account '{owner}' via GitHub OAuth by the official MCP Registry.",
            f"https://github.com/{owner}",
        ))
        publisher, publisher_url = owner, f"https://github.com/{owner}"
        avatar = f"https://github.com/{owner}.png"
    else:
        domain = ".".join(reversed(namespace.split(".")))
        publisher, publisher_url, avatar = domain, f"https://{domain}", None
        if namespace in hosting_namespaces:
            # The domain owner hosts servers authored by many others: publisher verified, author not.
            verification = "community"
            evidence.append(Evidence(
                "mcp_registry_hosting_namespace",
                f"Namespace {namespace} is domain-verified, but its servers point to repositories of "
                f"{HOSTING_MIN_OWNERS}+ different owners, so {domain} acts as a host and the author is not verified.",
                f"https://{domain}",
            ))
        else:
            verification = "official"
            evidence.append(Evidence(
                "mcp_registry_domain_namespace",
                f"Namespace {namespace} is verified by domain ownership of {domain} (DNS/HTTP challenge) in the official MCP Registry.",
                f"https://{domain}",
            ))

    icons = server.get("icons") or []
    image = next((https_or_none(i.get("src")) for i in icons if https_or_none(i.get("src"))), None)
    gh = github_owner_repo(repo_url)
    dedupe = f"mcp-src:{gh[0]}/{gh[1]}/{subfolder}".lower() if gh else None
    status = (meta.get("status") or "active").lower()
    env_vars = [
        {"name": e.get("name"), "isSecret": bool(e.get("isSecret")), "isRequired": bool(e.get("isRequired"))}
        for p in server.get("packages") or []
        for e in (p.get("environmentVariables") or [])
        if e.get("name")
    ]
    return CatalogRecord(
        tool_type="mcp",
        canonical_key=f"mcp:registry:{name.lower()}",
        name=server.get("title") or short,
        description=(server.get("description") or "").strip(),
        official_url=f"{REGISTRY}/v0/servers/{quote(name, safe='')}/versions/latest",
        external_id=name,
        repo_url=normalize_repo_url(repo_url) if gh else repo_url,
        website_url=https_or_none(server.get("websiteUrl")),
        image_url=image,
        publisher_name=publisher,
        publisher_url=publisher_url,
        publisher_avatar_url=avatar,
        upstream_updated_at=meta.get("updatedAt") or meta.get("publishedAt"),
        install_command=_install_command(server, short.split("/")[-1][:40] or "server"),
        tags=["mcp", "mcp-registry"],
        verification=verification,  # type: ignore[arg-type]
        evidence=evidence,
        source_metadata={
            "source": "mcp_registry",
            "registry_name": name,
            "version": server.get("version"),
            "status": status,
            "remotes": [{"type": r.get("type"), "url": r.get("url")} for r in server.get("remotes") or []],
            "packages": [
                {"registryType": p.get("registryType"), "identifier": p.get("identifier"), "version": p.get("version"),
                 "transport": (p.get("transport") or {}).get("type")}
                for p in server.get("packages") or []
            ],
            "environment_variables": env_vars,
            "repository_subfolder": subfolder or None,
        },
        dedupe_key=dedupe,
        available=status == "active",
    )


def sync_mcp_registry(ctx: SyncContext) -> None:
    source_id = ctx.source("Official MCP Registry", "https://registry.modelcontextprotocol.io", "registry", "json_api", 5)
    cursor = ctx.checkpoint.get("cursor")
    seen: set[str] = set(ctx.checkpoint.get("seen_names", []))
    hosting = set(ctx.store.get_checkpoint(HOSTING_KEY).get("namespaces", []))
    while True:
        params: dict[str, Any] = {"limit": 100}
        if cursor:
            params["cursor"] = cursor
        resp = ctx.client.get(f"{REGISTRY}/v0/servers", params=params)
        if resp.status_code != 200:
            ctx.counts.fail(f"http_{resp.status_code}")
            ctx.gaps.append(f"Registry page request failed with HTTP {resp.status_code}")
            ctx.partial = True
            break
        data = resp.json()
        batch: list[CatalogRecord] = []
        for item in data.get("servers") or []:
            meta = (item.get("_meta") or {}).get(OFFICIAL_META) or {}
            # The registry lists every published version; keep only the latest.
            if meta.get("isLatest") is False:
                continue
            ctx.counts.discovered += 1
            rec = registry_record(item, hosting)
            if rec is None:
                ctx.counts.reject("invalid_server_name")
                continue
            if rec.source_metadata.get("status") == "deleted":
                ctx.counts.reject("deleted_upstream")
                continue
            if not rec.description:
                ctx.counts.reasons["imported_without_description"] += 1
            if rec.external_id in seen:
                ctx.counts.duplicate += 1
                continue
            seen.add(rec.external_id)
            batch.append(rec)
        ctx.store.upsert(batch, source_id, ctx.counts)
        cursor = (data.get("metadata") or {}).get("nextCursor")
        ctx.save_checkpoint({"cursor": cursor, "seen_names": sorted(seen)})
        if not cursor or ctx.limit_reached():
            ctx.partial = ctx.partial or bool(cursor)
            break
    ctx.notes["hosting_namespaces"] = reclassify_hosting_namespaces(ctx)
    ctx.finish(source_id, key_prefix="mcp:registry:")


def reclassify_hosting_namespaces(ctx: SyncContext) -> list[str]:
    """Detect multi-author hosting namespaces from repository ownership and correct their entries."""
    with ctx.store.conn.cursor() as cur:
        cur.execute(
            """
            SELECT split_part(external_id, '/', 1) AS ns
            FROM tools
            WHERE canonical_key LIKE 'mcp:registry:%%' AND external_id NOT LIKE 'io.github.%%'
              AND repo_url LIKE 'https://github.com/%%'
            GROUP BY 1
            HAVING count(DISTINCT split_part(replace(lower(repo_url), 'https://github.com/', ''), '/', 1)) >= %s
            """,
            (HOSTING_MIN_OWNERS,),
        )
        namespaces = sorted(r["ns"] for r in cur.fetchall())
        for ns in namespaces:
            domain = ".".join(reversed(ns.split(".")))
            evidence = json.dumps([{
                "type": "mcp_registry_hosting_namespace",
                "detail": f"Namespace {ns} is domain-verified, but its servers point to repositories of "
                          f"{HOSTING_MIN_OWNERS}+ different owners, so {domain} acts as a host and the author is not verified.",
                "url": f"https://{domain}",
            }])
            cur.execute(
                """
                UPDATE tools SET publisher_verification = 'community', is_official = false,
                  verification_evidence = %s::jsonb, marketly_indexed_at = NULL, updated_at = now()
                WHERE canonical_key LIKE 'mcp:registry:%%' AND split_part(external_id, '/', 1) = %s
                  AND publisher_verification = 'official'
                  AND NOT verification_evidence @> '[{"type":"github_verified_org"}]'::jsonb
                """,
                (evidence, ns),
            )
        # Restore namespaces that no longer qualify as hosts (e.g. after a threshold change).
        cur.execute(
            """
            UPDATE tools SET publisher_verification = 'official', is_official = true,
              verification_evidence = jsonb_build_array(jsonb_build_object(
                'type', 'mcp_registry_domain_namespace',
                'detail', 'Namespace ' || split_part(external_id, '/', 1) || ' is verified by domain ownership (DNS/HTTP challenge) in the official MCP Registry.',
                'url', 'https://' || array_to_string(ARRAY(SELECT x FROM unnest(string_to_array(split_part(external_id, '/', 1), '.'))
                                                    WITH ORDINALITY AS t(x, i) ORDER BY i DESC), '.'))),
              marketly_indexed_at = NULL, updated_at = now()
            WHERE canonical_key LIKE 'mcp:registry:%%'
              AND verification_evidence @> '[{"type":"mcp_registry_hosting_namespace"}]'::jsonb
              AND NOT (split_part(external_id, '/', 1) = ANY(%s))
            """,
            (namespaces,),
        )
    ctx.store.conn.commit()
    ctx.store.save_checkpoint(HOSTING_KEY, {"namespaces": namespaces})
    return namespaces


SMITHERY = "https://registry.smithery.ai"


def sync_smithery(ctx: SyncContext) -> None:
    source_id = ctx.source("Smithery MCP Registry", "https://smithery.ai/", "registry", "json_api", 3)
    page = int(ctx.checkpoint.get("page", 1))
    total_count = None
    while True:
        resp = ctx.client.get(f"{SMITHERY}/servers", params={"pageSize": 100, "page": page})
        if resp.status_code != 200:
            ctx.counts.fail(f"http_{resp.status_code}")
            ctx.partial = True
            break
        data = resp.json()
        pag = data.get("pagination") or {}
        total_count = pag.get("totalCount")
        batch: list[CatalogRecord] = []
        for s in data.get("servers") or []:
            ctx.counts.discovered += 1
            qn = s.get("qualifiedName")
            if not qn or s.get("unlisted"):
                ctx.counts.reject("unlisted_or_unnamed")
                continue
            homepage = https_or_none(s.get("homepage"))
            gh = github_owner_repo(homepage)
            verified = bool(s.get("verified"))
            evidence = [Evidence(
                "smithery_verified_flag" if verified else "smithery_listing",
                f"Smithery {'marks this server as verified' if verified else 'lists this server (not verified by Smithery)'}; owner '{s.get('owner') or s.get('namespace') or 'unknown'}'.",
                f"https://smithery.ai/server/{qn}",
            )]
            batch.append(CatalogRecord(
                tool_type="mcp",
                canonical_key=f"mcp:smithery:{qn.lower()}",
                name=s.get("displayName") or qn,
                description=(s.get("description") or "").strip(),
                official_url=f"https://smithery.ai/server/{qn}",
                external_id=qn,
                repo_url=normalize_repo_url(homepage) if gh else None,
                website_url=homepage if not gh else None,
                image_url=https_or_none(s.get("iconUrl")),
                publisher_name=s.get("namespace") or s.get("owner"),
                install_count=int(s["useCount"]) if isinstance(s.get("useCount"), int) else None,
                install_count_source="Smithery uses" if isinstance(s.get("useCount"), int) else None,
                upstream_updated_at=s.get("createdAt"),
                tags=["mcp", "smithery"],
                verification="community" if verified else "unverified",
                evidence=evidence,
                source_metadata={"source": "smithery", "qualified_name": qn, "remote": s.get("remote"),
                                 "is_deployed": s.get("isDeployed"), "inactive": s.get("inactive")},
                dedupe_key=f"mcp-src:{gh[0]}/{gh[1]}/".lower() if gh else None,
                legacy_external_ids=[qn],
                available=not s.get("inactive"),
            ))
        ctx.store.upsert(batch, source_id, ctx.counts)
        total_pages = int(pag.get("totalPages") or page)
        page += 1
        ctx.save_checkpoint({"page": page})
        if page > total_pages or ctx.limit_reached():
            break
    if total_count and ctx.counts.discovered < int(total_count):
        ctx.gaps.append(
            f"Smithery reports {total_count} servers but its public endpoint pages only the first "
            f"{ctx.counts.discovered}; the rest needs an authenticated Smithery API key (not used)."
        )
    ctx.estimate = int(total_count) if total_count else None
    ctx.finish(source_id, key_prefix="mcp:smithery:")
