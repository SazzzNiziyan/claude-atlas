import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

async function runMigrations() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is required.");
  }

  const sql = postgres(databaseUrl, { max: 1 });
  const migrationsDir = path.join(process.cwd(), "src", "db", "migrations");

  try {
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
  } finally {
    await sql.end();
  }
}

runMigrations().catch((err) => {
  console.error("[migrate] Failed:", err);
  process.exit(1);
});
