/**
 * Provider-agnostic PostgreSQL connection settings (Supabase, Neon, Render,
 * self-hosted). Everything comes from environment variables; nothing is
 * provider-specific or hardcoded.
 *
 *   DATABASE_URL            application connection (may be a pooler URL)
 *   DATABASE_MIGRATION_URL  direct (non-pooled) URL for migrations; falls back to DATABASE_URL
 *   DB_POOL_MAX             max connections per process (default 5; free tiers allow few)
 *   DB_PREPARE              "true"/"false" to force prepared statements; default: auto
 *   DB_CONNECT_TIMEOUT      seconds (default 10)
 *   DB_IDLE_TIMEOUT         seconds before idle connections close (default 20)
 *   DB_MAX_LIFETIME         seconds before a connection is recycled (default 1800)
 *
 * SSL is controlled by the URL itself (e.g. `?sslmode=require`), which every
 * managed provider documents.
 */
import type { Options } from "postgres";

function intEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(raw) ? Math.min(max, Math.max(min, raw)) : fallback;
}

/**
 * Transaction-mode poolers (PgBouncer and compatibles) do not support named
 * prepared statements. Detected from common conventions; DB_PREPARE overrides.
 */
export function usesTransactionPooler(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      u.searchParams.get("pgbouncer") === "true" ||
      u.port === "6543" || // Supabase transaction pooler
      /-pooler\./.test(u.hostname) // Neon pooled endpoint
    );
  } catch {
    return false;
  }
}

export function preparedStatements(url: string): boolean {
  const flag = process.env.DB_PREPARE?.trim().toLowerCase();
  if (flag === "true") return true;
  if (flag === "false") return false;
  return !usesTransactionPooler(url);
}

/** Strip parameters that only describe the pooler; the server would reject them. */
export function cleanConnectionUrl(url: string): string {
  try {
    const u = new URL(url);
    u.searchParams.delete("pgbouncer");
    return u.toString();
  } catch {
    return url;
  }
}

export function connectionOptions(url: string, overrides: Partial<Options<Record<string, never>>> = {}) {
  return {
    max: intEnv("DB_POOL_MAX", 5, 1, 50),
    connect_timeout: intEnv("DB_CONNECT_TIMEOUT", 10, 1, 120),
    idle_timeout: intEnv("DB_IDLE_TIMEOUT", 20, 0, 3600),
    max_lifetime: intEnv("DB_MAX_LIFETIME", 1800, 60, 86400),
    prepare: preparedStatements(url),
    backoff: false,
    // Keep NOTICE messages (e.g. "relation already exists, skipping") out of production logs.
    onnotice: () => {},
    ...overrides,
  } as const;
}
