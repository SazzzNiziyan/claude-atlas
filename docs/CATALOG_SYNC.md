# Marketplace Catalogue Sync

How Claude Atlas imports Skills, MCP servers and plugins into PostgreSQL, keeps them current, and decides publisher verification. The database is the source of truth for every count shown in Marketly (`/marketly`, `/discover`) and `/admin`.

## Pipeline

```
connectors (services/genai/app/catalog_sync/connectors/*)
  -> CatalogRecord (normalised, source-attributed)
  -> CatalogStore.upsert  (canonical_key dedupe, seeded-row adoption, cross-source merge, provenance)
  -> github-enrich         (stars, licence, last push, avatar, verified-org evidence)
  -> marketly reindex (web) (categories + Atlas Score persisted to SQL)
  -> SQL marketplace engine (search, filters, sorts, pagination, facet counts)
```

| Source key | Source | Access used | Notes |
|---|---|---|---|
| `mcp-registry` | registry.modelcontextprotocol.io | Public REST API, cursor pagination | Latest version of each server only; deleted entries rejected; deprecated kept as unavailable |
| `smithery` | registry.smithery.ai | Public endpoint, 100/page | Public paging stops after 5 pages (500 servers); the rest needs a Smithery API key (not used) |
| `skills-sh` | www.skills.sh | `sitemap.xml` + public skill pages | `robots.txt` disallows `/api/` and `/search`; both are blocked in code. Data from schema.org JSON-LD (name, description, publisher, InstallAction count) |
| `plugin-marketplaces` | GitHub public repos | Code search (`.claude-plugin/marketplace.json`, size-partitioned, forks skipped) + raw manifests | Every entry in `plugins[]` becomes one plugin; the same plugin source in several marketplaces is stored once |
| `github-enrich` | GitHub GraphQL | Batched repository metadata | Stars, SPDX licence, last push, archived/missing, owner avatar, `Organization.isVerified` |

All connectors share `PoliteClient`: per-host pacing, retries with exponential backoff + jitter, `Retry-After` and GitHub rate-limit handling, robots.txt gate. Imported install commands are stored as text and **never executed**.

## Publisher verification (Official / Community / Unverified)

Official requires explicit evidence of publisher authenticity; popularity, stars or installs are never used.

| Evidence | Result |
|---|---|
| Publisher is the platform organisation (`anthropics`, `modelcontextprotocol`) | Official |
| MCP Registry domain namespace (e.g. `com.stripe/*`) verified by DNS/HTTP challenge | Official |
| ...but the namespace's servers point to repositories of 3+ different owners (a host such as `ai.smithery`) | Community |
| Source repository owned by a GitHub organisation with a verified domain | Official (re-checked every enrichment run) |
| Plugin listed in Anthropic's `claude-plugins-official` marketplace | Official |
| Known GitHub identity (MCP Registry `io.github.*` namespace, skill/plugin repository owner) | Community |
| Smithery `verified` flag | Community (identity asserted by Smithery) |
| No identity evidence | Unverified |

Each row stores its evidence in `tools.verification_evidence`, shown on the resource detail page.

## Running

```bash
# Database (Compose host port configurable if 5432 is taken)
POSTGRES_HOST_PORT=55432 docker compose up -d postgres redis
cd apps/web && DATABASE_URL=... pnpm db:migrate && DATABASE_URL=... pnpm db:seed

# Import (resumable: re-running continues from the checkpoint; --reset starts over)
cd services/genai
DATABASE_URL=... python -m app.catalog_sync.cli run mcp-registry
DATABASE_URL=... python -m app.catalog_sync.cli run all          # every source in order
DATABASE_URL=... python -m app.catalog_sync.cli run skills-sh --max-items 500

# Persist categories + Atlas Score (incremental; --all rebuilds everything)
cd apps/web && DATABASE_URL=... pnpm db:reindex-marketly
```

`GITHUB_TOKEN` (read-only, public repositories) is read from the repository `.env`, sent only as an `Authorization` header to `api.github.com`, and redacted from logs and run errors.

**Manual sync**: `/admin` → Catalogue Synchronisation → *Sync all sources* (queues a worker job via GenAI `/v1/catalog/sync`) or *Reindex Marketly*. **Scheduled sync**: set `CATALOG_SYNC_INTERVAL_HOURS` for the worker; it enqueues one full run per interval (Redis `SET NX` guard) and calls the web app's internal reindex endpoint afterwards.

## Safety guarantees

* Upserts are idempotent (`tools.canonical_key` partial unique index); re-runs report `unchanged`.
* Editorial and community columns (ratings, bookmarks, featured, archived status) are never overwritten; archived rows are never republished.
* Records without a description are stored as `draft` (not shown) until a source provides one.
* Values supplied by enrichment or another source are kept when a later sync has none.
* Rows not seen by a **complete** run are flagged `missing_from_source`, never deleted.
* Every run is recorded in `catalog_sync_runs` with discovered / inserted / updated / unchanged / duplicate / rejected / failed counts, rejection reasons and coverage gaps.
