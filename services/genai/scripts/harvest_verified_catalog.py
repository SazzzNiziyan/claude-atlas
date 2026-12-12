from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

import httpx

from app.sources.connectors import (
    USER_AGENT,
    fetch_academy_courses,
    fetch_anthropic_skills_repo,
    fetch_claude_code_docs,
    fetch_claude_marketplace,
    fetch_claude_plugins_official,
    fetch_claudemarket_api,
    fetch_docs_anthropic_llms,
    fetch_mcp_official_servers,
    fetch_sitemap_directory,
    fetch_smithery_registry,
)
from app.sources.pipeline import deduplicate_candidates


def main() -> None:
    repo_root = Path(__file__).resolve().parents[3]
    out_path = repo_root / "apps" / "web" / "src" / "db" / "data" / "verified_ecosystem_catalog.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    sources_meta: list[dict] = []
    all_items = []
    now_iso = datetime.now(UTC).isoformat()

    with httpx.Client(timeout=20.0, follow_redirects=True, headers={"User-Agent": USER_AGENT}) as client:
        runners = [
            ("anthropics/claude-plugins-official", lambda: fetch_claude_plugins_official(client)),
            ("anthropics/skills", lambda: fetch_anthropic_skills_repo(client)),
            ("modelcontextprotocol/servers", lambda: fetch_mcp_official_servers(client)),
            ("academy.claude.com", lambda: fetch_academy_courses(client)),
            ("claude.com/marketplace", lambda: fetch_claude_marketplace(client)),
            ("docs.anthropic.com", lambda: fetch_docs_anthropic_llms(client, limit=45)),
            ("code.claude.com/docs/en/", lambda: fetch_claude_code_docs(client, limit=40)),
            ("claudemarket.ai", lambda: fetch_claudemarket_api(client, per_type_limit=30)),
            ("smithery.ai", lambda: fetch_smithery_registry(client, page_size=50)),
            (
                "claude-marketplace.com",
                lambda: fetch_sitemap_directory(
                    client,
                    "https://claude-marketplace.com/",
                    "Claude-Marketplace.com",
                    "https://claude-marketplace.com/sitemap.xml",
                    limit=35,
                ),
            ),
            (
                "mcp.so",
                lambda: fetch_sitemap_directory(
                    client,
                    "https://mcp.so/",
                    "MCP.so Directory",
                    "https://mcp.so/sitemap.xml?section=skills",
                    limit=35,
                ),
            ),
        ]

        for label, fn in runners:
            try:
                outcome = fn()
                all_items.extend(outcome.items)
                sources_meta.append(
                    {
                        "name": outcome.source_name,
                        "baseUrl": outcome.base_url,
                        "sourceType": outcome.source_type,
                        "providerKind": outcome.provider_kind,
                        "isOfficial": outcome.is_official,
                        "accessStatus": outcome.access_status,
                        "discoveredCount": len(outcome.items),
                        "importedCount": len(outcome.items),
                        "totalAvailableEstimate": outcome.total_available_estimate,
                        "inaccessibleSections": outcome.inaccessible_sections,
                        "lastDiscoveryStatus": "success",
                        "lastSuccessfulSyncAt": now_iso,
                    }
                )
                print(f"[OK] {label}: {len(outcome.items)} items (est={outcome.total_available_estimate}, status={outcome.access_status})")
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
                        "importedCount": 0,
                        "totalAvailableEstimate": None,
                        "inaccessibleSections": [str(exc)],
                        "lastDiscoveryStatus": "failed",
                        "lastSuccessfulSyncAt": None,
                    }
                )

    unique_items, duplicates = deduplicate_candidates(all_items)
    payload = {
        "harvestedAt": now_iso,
        "totalUniqueResources": len(unique_items),
        "duplicatesRemoved": duplicates,
        "sources": sources_meta,
        "resources": [item.__dict__ for item in unique_items],
    }
    out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"Wrote {len(unique_items)} unique verified resources ({duplicates} duplicates merged) to {out_path}")


if __name__ == "__main__":
    main()
