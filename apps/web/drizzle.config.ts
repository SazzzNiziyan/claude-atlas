import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://claude_atlas:change_me_in_production@localhost:5432/claude_atlas",
  },
  verbose: true,
  strict: true,
});
