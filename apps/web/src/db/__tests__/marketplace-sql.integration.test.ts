import { afterAll, beforeAll, describe, expect, it } from "vitest";

const enabled = process.env.RUN_DB_INTEGRATION === "1" && Boolean(process.env.DATABASE_URL);

describe.skipIf(!enabled)("Live database: SQL marketplace engine", () => {
  let mod: typeof import("@/lib/marketly/directory");
  let dbmod: typeof import("@/db");

  const base = {
    section: null,
    group: null,
    category: null,
    q: "",
    sort: "quality" as const,
    origin: "all" as const,
    difficulty: "all" as const,
    surface: "all" as const,
    page: 1,
  };

  beforeAll(async () => {
    dbmod = await import("@/db");
    const { reindexMarketly } = await import("@/lib/marketly/reindex");
    await reindexMarketly(dbmod.pgClient, { all: true });
    mod = await import("@/lib/marketly/directory");
    mod.clearMarketlyCache();
  }, 120_000);

  afterAll(async () => {
    await dbmod?.pgClient.end({ timeout: 5 });
  });

  it("section totals equal the database counts", async () => {
    const r = await mod.queryDirectorySql({ ...base, section: "mcp" });
    const [{ n }] = await dbmod.pgClient<{ n: number }[]>`
      SELECT count(*)::int AS n FROM tools WHERE publication_status = 'published' AND tool_type = 'mcp'`;
    expect(r.totalCount).toBe(n);
    expect(r.taxonomyCounts.mcp.total).toBe(n);
    expect(r.dbConnected).toBe(true);
  });

  it("category filtering matches the facet counts and pages do not overlap", async () => {
    const first = await mod.queryDirectorySql({ ...base, section: "mcp" });
    const [cat] = Object.entries(first.taxonomyCounts.mcp.categoryCounts).sort((a, b) => b[1] - a[1]);
    expect(cat).toBeDefined();
    const r = await mod.queryDirectorySql({ ...base, section: "mcp", category: cat[0] });
    expect(r.totalCount).toBe(cat[1]);
    for (const e of r.entries) expect(e.tool.marketlyCategories).toContain(cat[0]);

    const p1 = await mod.queryDirectorySql({ ...base, section: null, page: 1 });
    const p2 = await mod.queryDirectorySql({ ...base, section: null, page: 2 });
    const s1 = new Set(p1.entries.map((e) => e.tool.slug));
    expect(p1.entries.length).toBeLessThanOrEqual(24);
    expect(p2.entries.some((e) => s1.has(e.tool.slug))).toBe(false);
    const scores = p1.entries.map((e) => e.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });

  it("publisher filter and search are applied in SQL", async () => {
    const official = await mod.queryDirectorySql({ ...base, origin: "official" });
    for (const e of official.entries) expect(e.tool.publisherVerification).toBe("official");
    const [{ name }] = await dbmod.pgClient<{ name: string }[]>`
      SELECT name FROM tools WHERE publication_status = 'published' AND tool_type = 'skill' ORDER BY name LIMIT 1`;
    const found = await mod.queryDirectorySql({ ...base, q: name });
    expect(found.entries.map((e) => e.tool.name)).toContain(name);
  });
});
