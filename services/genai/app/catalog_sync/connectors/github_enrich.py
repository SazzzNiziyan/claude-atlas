"""Enrich imported resources with GitHub repository metadata (GraphQL, batched).

Sets repository stars, SPDX licence, last push date, archived/missing status and
owner avatar. Publisher verification is upgraded to "official" only on explicit
evidence: the source repository belongs to a GitHub organisation whose domain
GitHub has verified (Organization.isVerified). It is downgraded again if that
evidence disappears. Popularity is never used as evidence.
"""
from __future__ import annotations

import json
import logging
import re

from app.catalog_sync.base import SyncContext

logger = logging.getLogger("claude_atlas.catalog_sync.github")

GRAPHQL = "https://api.github.com/graphql"
BATCH = 40
SAFE = re.compile(r"^[A-Za-z0-9_.-]{1,100}$")
FIELDS = """stargazerCount isArchived pushedAt licenseInfo { spdxId }
  owner { login avatarUrl __typename ... on Organization { isVerified } }"""


def _query(pairs: list[tuple[str, str]]) -> str:
    parts = [f'r{i}: repository(owner: "{o}", name: "{n}") {{ {FIELDS} }}' for i, (o, n) in enumerate(pairs)]
    return "query { " + " ".join(parts) + " rateLimit { remaining resetAt } }"


def sync_github_enrichment(ctx: SyncContext) -> None:
    source_id = ctx.source("GitHub repository metadata", "https://api.github.com/graphql", "github", "github_graphql", 4)
    with ctx.store.conn.cursor() as cur:
        cur.execute(
            """
            SELECT DISTINCT lower(repo_url) AS repo FROM tools
            WHERE canonical_key IS NOT NULL AND repo_url ILIKE 'https://github.com/%%'
            ORDER BY 1
            """
        )
        repos = [r["repo"] for r in cur.fetchall()]
    start = int(ctx.checkpoint.get("index", 0))
    ctx.estimate = len(repos)
    stats = {"repos": len(repos), "missing": 0, "archived": 0, "verified_org_repos": 0}
    for i in range(start, len(repos), BATCH):
        chunk = repos[i : i + BATCH]
        pairs = []
        for url in chunk:
            owner, name = url.removeprefix("https://github.com/").split("/")[:2]
            if SAFE.match(owner) and SAFE.match(name):
                pairs.append((owner, name))
            else:
                ctx.counts.reject("unsafe_repo_name")
        if not pairs:
            continue
        r = ctx.client.post(GRAPHQL, json={"query": _query(pairs)}, github_auth=True)
        if r.status_code != 200:
            ctx.counts.fail(f"graphql_http_{r.status_code}")
            ctx.partial = True
            continue
        data = (r.json() or {}).get("data") or {}
        with ctx.store.conn.cursor() as cur:
            for idx, (owner, name) in enumerate(pairs):
                ctx.counts.discovered += 1
                repo = data.get(f"r{idx}")
                url = f"https://github.com/{owner}/{name}"
                if repo is None:
                    stats["missing"] += 1
                    cur.execute(
                        """UPDATE tools SET availability_status = 'repository_unavailable', updated_at = now()
                           WHERE lower(repo_url) = %s AND availability_status <> 'repository_unavailable'""",
                        (url,),
                    )
                    ctx.counts.reject("repository_not_found")
                    continue
                o = repo.get("owner") or {}
                verified_org = o.get("__typename") == "Organization" and bool(o.get("isVerified"))
                stats["archived"] += int(bool(repo.get("isArchived")))
                stats["verified_org_repos"] += int(verified_org)
                spdx = ((repo.get("licenseInfo") or {}).get("spdxId") or "").strip()
                evidence = json.dumps([{
                    "type": "github_verified_org",
                    "detail": f"Source repository is owned by the GitHub organisation '{o.get('login')}', whose domain GitHub has verified.",
                    "url": f"https://github.com/{o.get('login')}",
                }])
                cur.execute(
                    """
                    UPDATE tools SET
                      github_stars = %(stars)s,
                      license_spdx = coalesce(license_spdx, %(spdx)s),
                      upstream_updated_at = CASE WHEN tool_type = 'mcp' AND upstream_updated_at IS NOT NULL
                                                 THEN upstream_updated_at ELSE %(pushed)s::timestamptz END,
                      publisher_avatar_url = coalesce(%(avatar)s, publisher_avatar_url),
                      availability_status = CASE WHEN %(archived)s THEN 'archived_upstream'
                                                 WHEN availability_status IN ('repository_unavailable','archived_upstream') THEN 'available'
                                                 ELSE availability_status END,
                      publisher_verification = CASE
                        WHEN %(verified)s AND publisher_verification = 'community' THEN 'official'
                        WHEN NOT %(verified)s AND publisher_verification = 'official'
                             AND verification_evidence @> '[{"type":"github_verified_org"}]'::jsonb
                             AND NOT verification_evidence @> '[{"type":"platform_owner"}]'::jsonb
                             AND NOT verification_evidence @> '[{"type":"mcp_registry_domain_namespace"}]'::jsonb
                          THEN 'community'
                        ELSE publisher_verification END,
                      verification_evidence = CASE
                        WHEN %(verified)s AND NOT verification_evidence @> '[{"type":"github_verified_org"}]'::jsonb
                          THEN verification_evidence || %(evidence)s::jsonb
                        WHEN NOT %(verified)s THEN coalesce((SELECT jsonb_agg(e) FROM jsonb_array_elements(verification_evidence) e
                                                    WHERE e->>'type' <> 'github_verified_org'), '[]'::jsonb)
                        ELSE verification_evidence END,
                      is_official = (CASE
                        WHEN %(verified)s AND publisher_verification = 'community' THEN 'official'
                        ELSE publisher_verification END) = 'official',
                      marketly_indexed_at = CASE WHEN github_stars IS DISTINCT FROM %(stars)s THEN NULL ELSE marketly_indexed_at END
                    WHERE lower(repo_url) = %(url)s
                    """,
                    {
                        "stars": repo.get("stargazerCount"),
                        "spdx": spdx if spdx and spdx not in ("NOASSERTION", "OTHER") else None,
                        "pushed": repo.get("pushedAt"),
                        "avatar": o.get("avatarUrl") if (o.get("login") or "").lower() == owner else None,
                        "archived": bool(repo.get("isArchived")),
                        "verified": verified_org and (o.get("login") or "").lower() == owner,
                        "evidence": evidence,
                        "url": url,
                    },
                )
                ctx.counts.updated += cur.rowcount
        ctx.store.conn.commit()
        ctx.save_checkpoint({"index": i + len(chunk)})
        if ctx.limit_reached():
            break
    ctx.notes.update(stats)
    ctx.finish(source_id)
