/**
 * Forward-only migration runner (the production equivalent of `migrate deploy`).
 *
 * - Applies src/db/migrations/*.sql in order, each in its own transaction, and
 *   records it in `_atlas_migrations`; already-applied files are skipped, so a
 *   re-run is safe. Nothing is ever dropped or reset automatically.
 * - Uses DATABASE_MIGRATION_URL (a direct, non-pooled connection) when set,
 *   otherwise DATABASE_URL.
 * - A session advisory lock prevents two deploys from migrating concurrently.
 * - Any failure exits non-zero so the deploy (and app start) is aborted.
 */
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { cleanConnectionUrl, connectionOptions } from "./connection-options";

const MIGRATION_LOCK_ID = 7_412_093_311; // arbitrary, stable advisory-lock key

async function runMigrations() {
  const databaseUrl = process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_MIGRATION_URL or DATABASE_URL environment variable is required.");
  }

  const sql = postgres(
    cleanConnectionUrl(databaseUrl),
    connectionOptions(databaseUrl, { max: 1, idle_timeout: 0 }),
  );
  const migrationsDir = path.join(process.cwd(), "src", "db", "migrations");

  try {
    // Fail fast instead of hanging the deploy if a migration is blocked by another session.
    await sql`SET lock_timeout = '30s'`;
    const [{ locked }] = await sql<{ locked: boolean }[]>`SELECT pg_try_advisory_lock(${MIGRATION_LOCK_ID}) AS locked`;
    if (!locked) {
      throw new Error("Another migration run holds the migration lock; aborting.");
    }
    await sql`
      CREATE TABLE IF NOT EXISTS _atlas_migrations (
        filename text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `;

    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    for (const file of files) {
      const existing = await sql<{ filename: string }[]>`
        SELECT filename FROM _atlas_migrations WHERE filename = ${file}
      `;
      if (existing.length > 0) {
        console.log(`[migrate] Skipping already applied: ${file}`);
        continue;
      }

      const content = fs.readFileSync(path.join(migrationsDir, file), "utf-8");
      console.log(`[migrate] Applying ${file}...`);
      await sql.begin(async (tx) => {
        await tx.unsafe(content);
        await tx.unsafe(
          `INSERT INTO _atlas_migrations (filename) VALUES ($1)`,
          [file],
        );
      });
      console.log(`[migrate] Applied ${file}`);
    }
    await sql`SELECT pg_advisory_unlock(${MIGRATION_LOCK_ID})`;
  } finally {
    await sql.end();
  }
}

runMigrations().catch((err) => {
  console.error("[migrate] Failed:", err);
  process.exit(1);
});
