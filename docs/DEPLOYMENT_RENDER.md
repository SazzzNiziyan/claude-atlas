# Deploying Claude Atlas: Render Free + Neon Free

Scope: the **Next.js web app only**. Python services (GenAI, worker, MCP, A2A) are deferred; the web app runs without them (assistant and admin "sync" actions report the service as unavailable). Configuration lives in `render.yaml`.

## 1. Environment variables (Render → service → Environment)

| Variable | Required | Value |
|---|---|---|
| `DATABASE_URL` | **Yes** | Neon **pooled** connection string (host contains `-pooler`), ending `?sslmode=require`. Prepared statements are disabled automatically for `-pooler` hosts. |
| `DATABASE_MIGRATION_URL` | **Yes** | Neon **direct** connection string (same, without `-pooler`), `?sslmode=require`. Used only by migrations and scripts. |
| `AUTH_SECRET` | **Yes** | ≥ 32 random characters (`render.yaml` generates one). Placeholders are rejected at startup. |
| `AUTH_URL` | **Yes** | `https://<service>.onrender.com` (or custom domain) |
| `AUTH_TRUST_HOST` | **Yes** | `true` (Render terminates TLS in front of the app) |
| `NODE_VERSION` | **Yes** | `22` |
| `DB_POOL_MAX` | Recommended | `3` (connections per instance) |
| `NEXT_TELEMETRY_DISABLED` | Optional | `1` |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET`, `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Optional | OAuth sign-in; provider hidden when unset |
| `REDIS_URL` | Optional | Shared rate limits; without it limits are in-memory per instance |
| `NEXT_PUBLIC_SANITY_*`, `SANITY_API_READ_TOKEN`, `SANITY_WEBHOOK_SECRET` | Optional | Editorial content; site works without |
| `CSRF_TRUSTED_ORIGINS` | Optional | Extra allowed origins, comma-separated |
| `DB_PREPARE`, `DB_CONNECT_TIMEOUT`, `DB_IDLE_TIMEOUT`, `DB_MAX_LIFETIME` | Optional | Overrides (see `apps/web/src/db/connection-options.ts`) |

**Never set on Render:** `NODE_ENV` (breaks the build: devDependencies are skipped), `SKIP_ENV_CHECK`, `GENAI_SERVICE_URL`, `INTERNAL_SERVICE_TOKEN` (services deferred), `GITHUB_TOKEN` (only the local importer uses it).

## 2. First deployment

1. **Neon**: create a project (pick the region closest to your Render region). Copy the *pooled* and *direct* connection strings (Dashboard → Connect). pgvector and pgcrypto are available; migration 0001 enables them.
2. **Schema + reference data** (from your machine, once):
   ```bash
   cd apps/web
   DATABASE_URL="<neon direct url>" pnpm db:migrate        # second run must print only "Skipping"
   DATABASE_URL="<neon direct url>" NODE_ENV=production pnpm db:seed   # roles, permissions, categories, sources, base catalogue; no demo users
   ```
3. **Catalogue** (from your machine; the local source is only read, never modified):
   ```bash
   cd apps/web
   # Full catalogue (185,621 resources -> ~650 MB on Neon, fits the 1 GiB Free branch limit).
   # Use a compact copy (pg_dump | pg_restore into e.g. claude_atlas_fullsim) or claude_atlas itself.
   CATALOG_SOURCE_URL="<local db url>" DATABASE_URL_UNPOOLED="<neon direct url>" pnpm db:import-catalog --dry-run
   CATALOG_SOURCE_URL="<local db url>" DATABASE_URL_UNPOOLED="<neon direct url>" pnpm db:import-catalog
   DATABASE_URL="<neon direct url>" pnpm db:reindex-marketly
   ```
   Moves 1,000 resources (with tags and provenance) per transaction; existing rows win on
   conflict (canonical_key / slug), nothing is truncated, and re-running resumes safely.
   Stops if Neon exceeds `IMPORT_MAX_DB_MB` (default 900). For a smaller footprint, point it at a
   curated database built with `python -m app.catalog_sync.cli export-curated` instead.
4. **Render**: New → Blueprint → select the repository (uses `render.yaml`). Fill the `sync: false` variables (§1). Deploy. The build runs `db:migrate` (already applied → skipped) then `next build`.
5. **Admin account**: register on the live site, then
   `DATABASE_URL="<neon direct url>" pnpm --filter @claude-atlas/web db:promote-admin you@example.com`.
6. **Monitoring**: UptimeRobot → HTTP(s) monitor → `https://<service>.onrender.com/api/health/live`, interval 5 min, keyword (optional) `"status":"ok"`.

## 3. Migrations (every later deploy)

* New schema changes = new `apps/web/src/db/migrations/00NN_*.sql`, written idempotently (`IF NOT EXISTS`, guarded `DO $$`). Never edit an applied file.
* Render runs `pnpm --filter @claude-atlas/web db:migrate` in the **build** (Free has no pre-deploy step): once per deploy, never on restart. It uses `DATABASE_MIGRATION_URL`, takes an advisory lock (no concurrent runs), sets `lock_timeout`, applies each file in its own transaction and records it in `_atlas_migrations`. Any failure fails the build, so the previous version keeps serving.
* Nothing drops, truncates or resets data automatically. `drizzle-kit` is not used for production schema changes.

## 4. Health endpoints

| URL | Purpose | Touches DB? |
|---|---|---|
| `/api/health/live` (GET, HEAD) | Render health check + UptimeRobot | **No** (verified: 41 requests, 0 sessions, 0 transactions) |
| `/api/health/ready` | Manual / deploy verification; 503 + `"unavailable"`/`"timeout"` if PostgreSQL is down | Yes (one `SELECT 1`, 8 s timeout for Neon wake-up) |
| `/api/health` | Backwards compatible = liveness; `?ready=1` = readiness | Only with `?ready=1` |

## 5. Post-deployment verification

1. `curl -I https://<service>.onrender.com/api/health/live` → `200`.
2. `curl https://<service>.onrender.com/api/health/ready` → `{"status":"ready",...}` (first call may take a few seconds while Neon resumes).
3. Open `/marketly`: counts show your curated totals and **no** "database unavailable" banner.
4. Open `/marketly/skills`, a category, and a resource detail page.
5. Register, sign in, bookmark a resource, sign out.
6. Sign in as the promoted admin → `/admin` loads.
7. Render logs: no `[startup] Refusing to start`, no `[catalog] ... serving verified JSON snapshot`.

## 6. Backup, restore, rollback

* **Backups (do this; free tiers have no automatic backups you can rely on):**
  `pg_dump "<neon direct url>" -Fc --no-owner -f atlas-$(date +%F).dump` (weekly and before every migration).
* **Restore** into an empty database: `pg_restore --no-owner --clean --if-exists -d "<target direct url>" atlas-YYYY-MM-DD.dump` (run only against a database you intend to overwrite).
* **App rollback:** Render → Deploys → *Rollback* to a previous deploy. Migrations are forward-only and additive, so older app versions keep working against a newer schema.
* **Schema rollback:** write a new forward migration; restore from a dump only as a last resort.

## 7. Free-tier limits (as of Dec 2026; re-check provider pages)

| Component | Limit | Effect |
|---|---|---|
| Render Free web | Sleeps after ~15 min without traffic; ~1 min cold start; 750 instance-hours/workspace/month; 512 MB RAM | A 5-min UptimeRobot check keeps it awake (~744 h/month, within 750). No background workers on Free. |
| Neon Free | 1 GB storage per project; 100 CU-hours/month; compute suspends after 5 min idle; writes fail above 1 GB | Liveness checks do not wake Neon. Real page views do; a 0.25 CU compute awake ~400 h/month fits. Heavy traffic can exhaust CU-hours → database suspended until next month. |
| Backups | Not guaranteed on free tiers | Keep your own `pg_dump` files. |
| Catalogue freshness | No scheduled sync on Free | Refresh manually: run the importer locally, then `export-curated` + `db:reindex-marketly` against Neon. |

Neither provider guarantees uninterrupted availability on free plans; treat this as a best-effort deployment.
