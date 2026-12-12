from __future__ import annotations

import json
from pathlib import Path

import httpx

from app.sources.connectors import USER_AGENT
from app.sources.website_extractor import (
    enrich_github_repo_website,
    extract_website_from_source_record,
    parse_github_owner_repo,
)


def repair_catalog(catalog_path: Path, *, max_github_api_checks: int = 45) -> dict[str, object]:
    payload = json.loads(catalog_path.read_text(encoding="utf-8"))
    resources: list[dict] = payload.get("resources", [])

    repaired_from_existing = 0
    repaired_from_github = 0
    no_website_count = 0
    same_off_repo_count = 0
    github_api_checks = 0
    rate_limited = False
    repaired_samples: list[dict[str, str | None]] = []

    # Prioritize MCP servers (especially blender-mcp) and records where official_url == repo_url
    indexed = list(enumerate(resources))
    indexed.sort(
        key=lambda pair: (
            0 if "blender" in str(pair[1].get("name", "")).lower() else 1,
            0 if pair[1].get("tool_type") == "mcp" else 1,
            0
            if pair[1].get("official_url")
            and pair[1].get("repo_url")
            and str(pair[1]["official_url"]).rstrip("/") == str(pair[1]["repo_url"]).rstrip("/")
            else 1,
        )
    )

    with httpx.Client(
        timeout=10.0,
        follow_redirects=True,
        headers={"User-Agent": USER_AGENT, "Accept": "application/vnd.github+json"},
    ) as client:
        for _, rec in indexed:
            official_url = rec.get("official_url")
            repo_url = rec.get("repo_url")
            docs_url = rec.get("docs_url")
            source_base_url = rec.get("source_base_url")

            if official_url and repo_url and official_url.rstrip("/") == repo_url.rstrip("/"):
                same_off_repo_count += 1

            # Ensure explicit nullable field exists
            if "website_url" not in rec:
                rec["website_url"] = None

            # 1. Check if existing official_url is already a verified non-repo, non-docs, non-directory website
            if not rec["website_url"] and official_url:
                site, evidence = extract_website_from_source_record(
                    official_url,
                    repo_url=repo_url,
                    docs_url=docs_url,
                    source_base_url=source_base_url,
                )
                if site:
                    rec["website_url"] = site
                    rec["website_evidence"] = evidence
                    repaired_from_existing += 1
                    if len(repaired_samples) < 15:
                        repaired_samples.append(
                            {
                                "slug": rec["slug"],
                                "website_url": site,
                                "repo_url": repo_url,
                                "evidence": evidence,
                            }
                        )
                    continue

            # 2. Enrich GitHub-backed MCP/tool records cleanly (bounded, rate-limit safe)
            if not rec["website_url"] and repo_url:
                parsed = parse_github_owner_repo(repo_url)
                if parsed:
                    owner, repo = parsed
                    homepage_raw: str | None = None
                    if not rate_limited and github_api_checks < max_github_api_checks:
                        github_api_checks += 1
                        try:
                            api_resp = client.get(f"https://api.github.com/repos/{owner}/{repo}")
                            if api_resp.status_code in (403, 429):
                                rate_limited = True
                            elif api_resp.status_code == 200:
                                gh_json = api_resp.json()
                                hp = gh_json.get("homepage")
                                if isinstance(hp, str) and hp.strip():
                                    homepage_raw = hp.strip()
                        except Exception:
                            pass

                    # Always allow bounded raw.githubusercontent.com README/manifest check for MCP records
                    fetch_raw = rec.get("tool_type") == "mcp" or (
                        official_url and repo_url and official_url.rstrip("/") == repo_url.rstrip("/")
                    )
                    site, evidence = enrich_github_repo_website(
                        client,
                        repo_url=repo_url,
                        homepage_raw=homepage_raw,
                        docs_url=docs_url,
                        fetch_remote_files=bool(fetch_raw),
                    )
                    if site:
                        rec["website_url"] = site
                        rec["website_evidence"] = evidence
                        repaired_from_github += 1
                        if len(repaired_samples) < 15 or "blender" in str(rec.get("slug", "")):
                            repaired_samples.append(
                                {
                                    "slug": rec["slug"],
                                    "website_url": site,
                                    "repo_url": repo_url,
                                    "evidence": evidence,
                                }
                            )
                        continue

            if not rec.get("website_url"):
                rec["website_url"] = None
                no_website_count += 1

    catalog_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    return {
        "total_records": len(resources),
        "same_official_and_repo_count": same_off_repo_count,
        "repaired_from_existing": repaired_from_existing,
        "repaired_from_github": repaired_from_github,
        "total_repaired": repaired_from_existing + repaired_from_github,
        "no_website_found": no_website_count,
        "github_api_checks": github_api_checks,
        "rate_limited": rate_limited,
        "samples": repaired_samples,
    }


def main() -> None:
    repo_root = Path(__file__).resolve().parents[3]
    catalog_path = repo_root / "apps" / "web" / "src" / "db" / "data" / "verified_ecosystem_catalog.json"
    summary = repair_catalog(catalog_path)
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
