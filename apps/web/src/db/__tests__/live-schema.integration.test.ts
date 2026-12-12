import { is } from "drizzle-orm";
import { getTableConfig, isPgEnum, PgTable, type PgEnum } from "drizzle-orm/pg-core";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "../schema";

/**
 * Live database checks. These run only when RUN_DB_INTEGRATION=1 and a migrated
 * (and seeded) DATABASE_URL is available — see the `db-integration` CI job.
 * They verify that the hand-written SQL migrations and the Drizzle schema
 * describe the same database, which string-matching tests cannot prove.
 */
const enabled = process.env.RUN_DB_INTEGRATION === "1" && !!process.env.DATABASE_URL;

describe.skipIf(!enabled)("Live database: migrations vs Drizzle schema", () => {
  let sql: ReturnType<typeof postgres>;

  beforeAll(() => {
    sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  });

  afterAll(async () => {
    await sql?.end();
  });

  const exported = Object.values(schema) as unknown[];
  const tables = exported.filter((v): v is PgTable => is(v, PgTable));
  const enums = exported.filter((v): v is PgEnum<[string, ...string[]]> => isPgEnum(v));

  it("has every Drizzle table and column, with matching nullability", async () => {
    const rows = await sql<{ table_name: string; column_name: string; is_nullable: "YES" | "NO" }[]>`
      SELECT table_name, column_name, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
    `;
    const live = new Map<string, Map<string, boolean>>();
    for (const r of rows) {
      if (!live.has(r.table_name)) live.set(r.table_name, new Map());
      live.get(r.table_name)!.set(r.column_name, r.is_nullable === "NO");
    }

    const problems: string[] = [];
    for (const table of tables) {
      const cfg = getTableConfig(table);
      const liveCols = live.get(cfg.name);
      if (!liveCols) {
        problems.push(`missing table ${cfg.name}`);
        continue;
      }
      const declared = new Set(cfg.columns.map((c) => c.name));
      for (const col of cfg.columns) {
        if (!liveCols.has(col.name)) problems.push(`missing column ${cfg.name}.${col.name}`);
        else if (liveCols.get(col.name) !== col.notNull)
          problems.push(`nullability mismatch ${cfg.name}.${col.name} (schema.ts notNull=${col.notNull})`);
      }
      for (const name of liveCols.keys()) {
        if (!declared.has(name)) {
          problems.push(`column ${cfg.name}.${name} exists in DB but not in schema.ts`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("has every Drizzle enum with identical values", async () => {
    const rows = await sql<{ typname: string; label: string }[]>`
      SELECT t.typname, e.enumlabel AS label
      FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid
      ORDER BY t.typname, e.enumsortorder
    `;
    const live = new Map<string, string[]>();
    for (const r of rows) {
      if (!live.has(r.typname)) live.set(r.typname, []);
      live.get(r.typname)!.push(r.label);
    }
    for (const e of enums) {
      expect([...(live.get(e.enumName) ?? [])].sort(), e.enumName).toEqual([...e.enumValues].sort());
    }
  });

  it("recorded every migration file exactly once", async () => {
    const rows = await sql<{ filename: string }[]>`SELECT filename FROM _atlas_migrations ORDER BY filename`;
    const names = rows.map((r) => r.filename);
    expect(names).toContain("0004_source_monitoring_provenance.sql");
    expect(new Set(names).size).toBe(names.length);
  });

  it("seeded catalogue data with provenance and default origin classification", async () => {
    const [{ tools }] = await sql<{ tools: number }[]>`SELECT count(*)::int AS tools FROM tools`;
    const [{ provenance }] = await sql<{ provenance: number }[]>`
      SELECT count(*)::int AS provenance FROM tool_source_provenance
    `;
    const [{ unclassified }] = await sql<{ unclassified: number }[]>`
      SELECT count(*)::int AS unclassified FROM tools WHERE origin_kind IS NULL
    `;
    expect(tools).toBeGreaterThan(0);
    expect(provenance).toBeGreaterThan(0);
    expect(unclassified).toBe(0);
  });
});
