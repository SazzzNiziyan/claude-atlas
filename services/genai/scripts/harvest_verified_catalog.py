from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

import httpx

from app.sources.connectors import (
    USER_AGENT,
    fetch_academy_courses,
    fetch_anthropic_cookbooks,
    fetch_anthropic_skills_repo,
    fetch_claude_code_docs,
    fetch_claude_marketplace,
    fetch_claude_plugins_official,
    fetch_claudemarket_api,
    fetch_docs_anthropic_llms,
    fetch_github_org_repos,
    fetch_mcp_official_servers,
    fetch_sitemap_directory,
    fetch_smithery_registry,
)
from app.sources.pipeline import deduplicate_candidates, validate_candidates
from app.youtube.harvester import harvest_real_youtube_catalog


def main() -> None:
    repo_root = Path(__file__).resolve().parents[3]
    data_dir = repo_root / "apps" / "web" / "src" / "db" / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    out_path = data_dir / "verified_ecosystem_catalog.json"
    yt_out_path = data_dir / "verified_videos_catalog.json"

    sources_meta: list[dict] = []
    all_items = []
    total_rejected = 0
    now_iso = datetime.now(UTC).isoformat()

    with httpx.Client(timeout=25.0, follow_redirects=True, headers={"User-Agent": USER_AGENT}) as client:
        runners = [
            ("anthropics/claude-plugins-official", lambda: fetch_claude_plugins_official(client)),
            ("anthropics/skills", lambda: fetch_anthropic_skills_repo(client)),
            ("anthropics/claude-cookbooks", lambda: fetch_anthropic_cookbooks(client, limit=80)),
            ("github.com/anthropics (org)", lambda: fetch_github_org_repos(client, "anthropics", is_official=True, default_origin_kind="official_anthropic")),
            ("modelcontextprotocol/servers", lambda: fetch_mcp_official_servers(client)),
            ("github.com/modelcontextprotocol (org)", lambda: fetch_github_org_repos(client, "modelcontextprotocol", is_official=True, default_origin_kind="open_source")),
            ("academy.claude.com", lambda: fetch_academy_courses(client)),
            ("claude.com/marketplace", lambda: fetch_claude_marketplace(client)),
            ("docs.anthropic.com", lambda: fetch_docs_anthropic_llms(client, limit=400)),
            ("code.claude.com/docs/en/", lambda: fetch_claude_code_docs(client, limit=250)),
            ("claudemarket.ai", lambda: fetch_claudemarket_api(client, per_type_limit=150)),
            ("smithery.ai", lambda: fetch_smithery_registry(client, page_size=50, pages=8)),
            (
                "claude-marketplace.com",
                lambda: fetch_sitemap_directory(
                    client,
                    "https://claude-marketplace.com/",
                    "Claude-Marketplace.com",
                    "https://claude-marketplace.com/sitemap.xml",
                    limit=150,
                ),
            ),
            (
                "mcp.so (skills)",
                lambda: fetch_sitemap_directory(
                    client,
                    "https://mcp.so/",
                    "MCP.so Directory",
                    "https://mcp.so/sitemap.xml?section=skills",
                    limit=150,
                ),
            ),
        ]

        for label, fn in runners:
            try:
                outcome = fn()
                valid_items, rejected = validate_candidates(outcome.items)
                total_rejected += rejected
                all_items.extend(valid_items)
                sources_meta.append(
                    {
                        "name": outcome.source_name,
                        "baseUrl": outcome.base_url,
                        "sourceType": outcome.source_type,
                        "providerKind": outcome.provider_kind,
                        "isOfficial": outcome.is_official,
                        "accessStatus": outcome.access_status,
                        "discoveredCount": len(outcome.items),
                        "validatedCount": len(valid_items),
                        "rejectedCount": rejected,
                        "importedCount": len(valid_items),
                        "failedCount": 0,
                        "brokenLinksCount": 0,
                        "outdatedCount": 0,
                        "apiQuotaNote": outcome.api_quota_note,
                        "totalAvailableEstimate": outcome.total_available_estimate,
                        "inaccessibleSections": outcome.inaccessible_sections,
                        "lastDiscoveryStatus": "success",
                        "lastSuccessfulSyncAt": now_iso,
                    }
                )
                print(
                    f"[OK] {label}: discovered={len(outcome.items)} valid={len(valid_items)} rejected={rejected} "
                    f"(est={outcome.total_available_estimate}, status={outcome.access_status})"
                )
            except Exception as exc:
                print(f"[WARN] {label}: {exc}")
                sources_meta.append(
                    {
                        "name": label,
                        "baseUrl": f"https://{label}" if not label.startswith("http") else label,
                        "sourceType": "registry",
                        "providerKind": "sitemap_xml",
                        "isOfficial": False,
                        "accessStatus": "blocked",
                        "discoveredCount": 0,
                        "validatedCount": 0,
                        "rejectedCount": 0,
                        "importedCount": 0,
                        "failedCount": 1,
                        "brokenLinksCount": 0,
                        "outdatedCount": 0,
                        "apiQuotaNote": None,
                        "totalAvailableEstimate": None,
                        "inaccessibleSections": [str(exc)],
                        "lastDiscoveryStatus": "failed",
                        "lastSuccessfulSyncAt": None,
                    }
                )

        unique_items, duplicates = deduplicate_candidates(all_items)
        # Recompute per-source unique imported count honestly after cross-source deduplication
        count_by_base: dict[str, int] = {}
        for item in unique_items:
            count_by_base[item.source_base_url] = count_by_base.get(item.source_base_url, 0) + 1
        for src in sources_meta:
            if src["lastDiscoveryStatus"] == "success":
                src["importedCount"] = count_by_base.get(src["baseUrl"], src["importedCount"])

        payload = {
            "harvestedAt": now_iso,
            "totalUniqueResources": len(unique_items),
            "duplicatesRemoved": duplicates,
            "totalRejected": total_rejected,
            "sources": sources_meta,
            "resources": [item.__dict__ for item in unique_items],
        }
        out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        print(f"Wrote {len(unique_items)} unique verified resources ({duplicates} duplicates merged, {total_rejected} rejected) -> {out_path}")

        yt_payload = harvest_real_youtube_catalog(client)
        yt_out_path.write_text(json.dumps(yt_payload, indent=2), encoding="utf-8")
        print(
            f"Wrote {len(yt_payload['videos'])} verified real YouTube videos across {len(yt_payload['channels'])} channels "
            f"(unavailable={yt_payload['unavailableCount']}) -> {yt_out_path}"
        )


if __name__ == "__main__":
    main()
