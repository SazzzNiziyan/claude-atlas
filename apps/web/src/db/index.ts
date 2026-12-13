import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const DEV_DATABASE_URL = "postgresql://claude_atlas:change_me_in_production@localhost:5432/claude_atlas";

/**
 * The development default uses a publicly known password. In production a missing
 * DATABASE_URL is a misconfiguration: use an unroutable placeholder so every query
 * fails (and the catalogue falls back to its read-only snapshot) instead of
 * silently connecting with default credentials.
 */
function resolveConnectionString(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.NODE_ENV === "production") {
    console.error("[db] DATABASE_URL is not set; refusing to use development default credentials.");
    return "postgresql://unconfigured@127.0.0.1:1/unconfigured";
  }
  return DEV_DATABASE_URL;
}

const connectionString = resolveConnectionString();

const globalForDb = globalThis as unknown as {
  pgClient: ReturnType<typeof postgres> | undefined;
};

export const pgClient =
  globalForDb.pgClient ??
  postgres(connectionString, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 2,
    backoff: false,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgClient = pgClient;
}

export const db = drizzle(pgClient, { schema });
export * from "./schema";
