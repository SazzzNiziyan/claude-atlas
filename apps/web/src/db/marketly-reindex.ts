/**
 * CLI: persist Marketly classification + Atlas Score into SQL.
 *
 *   DATABASE_URL=... pnpm db:reindex-marketly [--all]
 */
import postgres from "postgres";
import { reindexMarketly } from "@/lib/marketly/reindex";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  const sql = postgres(url, { max: 2 });
  try {
    const stats = await reindexMarketly(sql, { all: process.argv.includes("--all"), log: console.log });
    console.log(`[reindex] legacy verification backfilled: ${stats.backfilled}`);
    console.log(`[reindex] done: ${stats.processed} rows; ${stats.categoriesInUse} categories in use`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("[reindex] failed", err);
  process.exit(1);
});
