"""Catalogue sync CLI.

    python -m app.catalog_sync.cli run <source> [--max-items N] [--reset]
    python -m app.catalog_sync.cli stats
    python -m app.catalog_sync.cli maintain     # collapse verbatim plugin copies
    python -m app.catalog_sync.cli export-curated --target-url URL [--skill N --mcp N --plugin N] [--dry-run]

Sources: mcp-registry, smithery, skills-sh, plugin-marketplaces, github-enrich, all
Runs are resumable: an interrupted run continues from its checkpoint unless --reset.
"""
from __future__ import annotations

import argparse
import logging
import os
import sys
from pathlib import Path

from app.catalog_sync.base import SyncContext
from app.catalog_sync.connectors.github_enrich import sync_github_enrichment
from app.catalog_sync.connectors.mcp_sources import sync_mcp_registry, sync_smithery
from app.catalog_sync.connectors.plugin_marketplaces import sync_plugin_marketplaces
from app.catalog_sync.connectors.skills_sh import sync_skills_sh
from app.catalog_sync.export_curated import DEFAULT_QUOTAS, export, plan
from app.catalog_sync.http import PoliteClient, redact
from app.catalog_sync.maintenance import collapse_plugin_copies
from app.catalog_sync.store import CatalogStore

SOURCES = {
    "mcp-registry": sync_mcp_registry,
    "smithery": sync_smithery,
    "skills-sh": sync_skills_sh,
    "plugin-marketplaces": sync_plugin_marketplaces,
    "github-enrich": sync_github_enrichment,
}
ORDER = ["mcp-registry", "smithery", "skills-sh", "plugin-marketplaces", "github-enrich"]
ENV_KEYS = {"DATABASE_URL", "GITHUB_TOKEN", "POSTGRES_USER", "POSTGRES_PASSWORD", "POSTGRES_DB"}


def load_env() -> None:
    """Load only the needed keys from the repository .env (values are never printed)."""
    env_file = Path(__file__).resolve().parents[4] / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text(encoding="utf-8").splitlines():
        if "=" not in line or line.lstrip().startswith("#"):
            continue
        key, _, value = line.partition("=")
        key = key.strip()
        if key in ENV_KEYS and key not in os.environ:
            os.environ[key] = value.strip().strip('"').strip("'")


def make_client() -> PoliteClient:
    return PoliteClient(
        min_interval={
            "api.github.com": 0.8,
            "raw.githubusercontent.com": 0.15,
            "www.skills.sh": 0.34,
            "registry.modelcontextprotocol.io": 0.3,
            "registry.smithery.ai": 1.0,
        },
        default_interval=0.5,
    )


def run(source: str, max_items: int | None, reset: bool) -> int:
    store = CatalogStore(os.environ.get("DATABASE_URL", ""))
    client = make_client()
    ctx = SyncContext(source_key=source, store=store, client=client, max_items=max_items)
    try:
        ctx.begin(reset=reset)
        SOURCES[source](ctx)
        return 0
    except KeyboardInterrupt:
        ctx.fail(RuntimeError("interrupted; resumable from checkpoint"))
        return 130
    except Exception as exc:  # noqa: BLE001 - recorded on the run row, then re-raised as exit code
        logging.getLogger("claude_atlas.catalog_sync").error("%s failed: %s", source, redact(str(exc))[:500])
        ctx.fail(exc)
        return 1
    finally:
        client.close()
        store.close()


def stats() -> None:
    store = CatalogStore(os.environ.get("DATABASE_URL", ""))
    with store.conn.cursor() as cur:
        cur.execute(
            """
            SELECT tool_type, publisher_verification, count(*) AS n,
                   count(*) FILTER (WHERE publication_status = 'published') AS published
            FROM tools WHERE tool_type IN ('skill','mcp','plugin')
            GROUP BY 1, 2 ORDER BY 1, 2
            """
        )
        for row in cur.fetchall():
            print(row)
    store.close()


def export_curated_cmd(args: argparse.Namespace) -> int:
    source = os.environ.get("DATABASE_URL", "")
    quotas = {t: getattr(args, t) for t in DEFAULT_QUOTAS}
    total = 0
    for p in plan(source, quotas):
        total += p.estimated_bytes
        print(f"{p.tool_type:7} eligible={p.eligible:>7,} selected={p.selected:>7,} est={p.estimated_bytes / 1e6:7.1f} MB")
    print(f"estimated catalogue footprint: {total / 1e6:.1f} MB (plus ~15 MB base schema/seed)")
    if args.dry_run:
        return 0
    if not args.target_url:
        print("--target-url (or TARGET_DATABASE_URL) is required")
        return 2
    if args.target_url.split("?")[0] == source.split("?")[0]:
        print("refusing to export into the source database")
        return 2
    for t, c in export(source, args.target_url, quotas).items():
        print(f"{t}: discovered={c.discovered} inserted={c.inserted} updated={c.updated} "
              f"unchanged={c.unchanged} duplicate={c.duplicate} failed={c.failed}")
    print("Next: run `pnpm db:reindex-marketly` with DATABASE_URL set to the target.")
    return 0


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    load_env()
    parser = argparse.ArgumentParser(prog="catalog_sync")
    sub = parser.add_subparsers(dest="cmd", required=True)
    p_run = sub.add_parser("run")
    p_run.add_argument("source", choices=[*SOURCES, "all"])
    p_run.add_argument("--max-items", type=int, default=None)
    p_run.add_argument("--reset", action="store_true")
    sub.add_parser("stats")
    sub.add_parser("maintain")
    p_exp = sub.add_parser("export-curated", help="copy a curated subset into a (production) database")
    p_exp.add_argument("--target-url", default=os.environ.get("TARGET_DATABASE_URL", ""))
    for t, q in DEFAULT_QUOTAS.items():
        p_exp.add_argument(f"--{t}", type=int, default=q, help=f"max {t} resources (default {q})")
    p_exp.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    if args.cmd == "stats":
        stats()
        return 0
    if args.cmd == "export-curated":
        return export_curated_cmd(args)
    if args.cmd == "maintain":
        store = CatalogStore(os.environ.get("DATABASE_URL", ""))
        try:
            print(f"plugin copies hidden as duplicates: {collapse_plugin_copies(store)}")
        finally:
            store.close()
        return 0
    sources = ORDER if args.source == "all" else [args.source]
    code = 0
    for s in sources:
        code = run(s, args.max_items, args.reset) or code
    return code


if __name__ == "__main__":
    sys.exit(main())
