import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  // Migrations in src/db/migrations are hand-written, idempotent SQL applied by
  // src/db/migrate.ts. drizzle-kit output goes to a scratch folder so `db:generate`
  // can never drop an un-journaled 0000_*.sql into the applied migration set.
  // Use generated SQL only as a reference when writing the next numbered migration.
  out: "./drizzle-generated",
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://claude_atlas:change_me_in_production@localhost:5432/claude_atlas",
  },
  verbose: true,
  strict: true,
});
