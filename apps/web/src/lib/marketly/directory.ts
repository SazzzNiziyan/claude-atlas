/**
 * Marketplace query layer shared by /marketly/{section} and /discover.
 *
 * Primary engine: PostgreSQL. Search (tsvector + ILIKE), category/group filters
 * (GIN on tools.marketly_categories), publisher/difficulty/surface filters,
 * every sort order and LIMIT/OFFSET pagination run in SQL, so the catalogue can
 * hold tens of thousands of rows and the database is the source of truth for
 * every count. Categories and the Atlas Score are persisted by the reindex job
 * (src/db/marketly-reindex.ts) using the same taxonomy/classifier/ranking code.
 *
 * Fallback: if the database is unreachable, the in-memory engine serves the
 * bundled JSON snapshot (directory-memory.ts) with a visible banner.
 */
import { sql, type SQL } from "drizzle-orm";
import { cachedPublic, invalidatePublicCache } from "@/lib/public-cache";
import { db } from "@/db";
import { listPublishedTools, MAX_SEARCH_QUERY_LENGTH, escapeLikePattern, type CatalogTool } from "@/lib/catalog";
import { deriveMetrics } from "@/lib/marketly/metrics";
import type { MarketlySort } from "@/lib/marketly/params";
import {
  MARKETLY_SECTIONS,
  MARKETLY_SECTION_ORDER,
  sectionForToolType,
  type MarketlySectionId,
} from "@/lib/marketly/taxonomy";
import {
  clearMarketlyCache as clearMemoryCache,
  MARKETLY_PAGE_SIZE,
  queryDirectoryInMemory,
  type DirectoryQuery,
  type DirectoryResult,
  type MarketlyEntry,
  type SectionCounts,
} from "@/lib/marketly/directory-memory";

export { MARKETLY_PAGE_SIZE, queryDirectoryInMemory };
export type { DirectoryQuery, DirectoryResult, MarketlyEntry, SectionCounts };

/**
 * Facet counts are full-table aggregations that no index can serve, so they are cached
 * in memory (60s) and Redis (10 min, survives restarts). Catalogue changes invalidate
 * both via clearMarketlyCache().
 */
const FACET_TTL_SECONDS = 600;

interface Facets {
  taxonomyCounts: Record<MarketlySectionId, SectionCounts>;
  catalogTotal: number;
  officialCount: number;
  communityCount: number;
  unverifiedCount: number;
  /** Per tool type: how many rows have each optional metric (drives sort availability). */
  metricCoverage: Record<string, { installs: number; stars: number; updated: number }>;
  loadedAt: number;
}


/** Clears in-process caches immediately; resolves once Redis entries are deleted too. */
export function clearMarketlyCache(): Promise<void> {
  clearMemoryCache();
  return invalidatePublicCache();
}

const PUBLISHED = sql`publication_status = 'published'`;

function textArray(values: string[]): SQL {
  return sql`ARRAY[${sql.join(values.map((v) => sql`${v}`), sql`, `)}]::text[]`;
}

function typeArray(values: string[]): SQL {
  return sql`ARRAY[${sql.join(values.map((v) => sql`${v}`), sql`, `)}]::tool_type[]`;
}

function loadFacets(): Promise<Facets> {
  return cachedPublic("marketly:facets:v1", FACET_TTL_SECONDS, queryFacets);
}

async function queryFacets(): Promise<Facets> {
  // Distinct tools per category group (a tool in two categories of a group counts once).
  const groupExprs: SQL[] = [];
  const groupKeys: Array<[MarketlySectionId, string]> = [];
  for (const id of MARKETLY_SECTION_ORDER) {
    const section = MARKETLY_SECTIONS[id];
    for (const g of section.groups) {
      groupKeys.push([id, g.slug]);
      groupExprs.push(
        sql`count(*) FILTER (WHERE tool_type = ANY(${typeArray(section.toolTypes)}) AND marketly_categories && ${textArray(g.categories)})::int`,
      );
    }
  }

  // The three aggregations are independent: run them concurrently.
  const [typeResult, catResult, groupResult] = await Promise.all([
    db.execute(sql`
      SELECT tool_type::text AS t, count(*)::int AS total,
        count(*) FILTER (WHERE publisher_verification = 'official')::int AS official,
        count(*) FILTER (WHERE publisher_verification = 'community')::int AS community,
        count(*) FILTER (WHERE publisher_verification = 'unverified')::int AS unverified,
        count(install_count)::int AS installs, count(github_stars)::int AS stars,
        count(upstream_updated_at)::int AS updated
      FROM tools WHERE ${PUBLISHED} GROUP BY 1
    `),
    db.execute(sql`
      SELECT tool_type::text AS t, c, count(*)::int AS n
      FROM tools, unnest(marketly_categories) AS c WHERE ${PUBLISHED} GROUP BY 1, 2
    `),
    db.execute(
      sql`SELECT ${sql.join(groupExprs.map((e, i) => sql`${e} AS ${sql.raw(`g${i}`)}`), sql`, `)} FROM tools WHERE ${PUBLISHED}`,
    ),
  ]);
  const typeRows = typeResult as unknown as Array<Record<string, number | string>>;
  const catRows = catResult as unknown as Array<{ t: string; c: string; n: number }>;
  const [groupRow] = groupResult as unknown as Array<Record<string, number>>;

  const taxonomyCounts = Object.fromEntries(
    MARKETLY_SECTION_ORDER.map((id) => [id, { total: 0, groupCounts: {}, categoryCounts: {} } as SectionCounts]),
  ) as Record<MarketlySectionId, SectionCounts>;
  const metricCoverage: Facets["metricCoverage"] = {};
  let official = 0;
  let community = 0;
  let unverified = 0;
  let total = 0;
  for (const r of typeRows) {
    const t = String(r.t);
    const section = sectionForToolType(t as CatalogTool["toolType"]);
    taxonomyCounts[section].total += Number(r.total);
    total += Number(r.total);
    official += Number(r.official);
    community += Number(r.community);
    unverified += Number(r.unverified);
    metricCoverage[t] = { installs: Number(r.installs), stars: Number(r.stars), updated: Number(r.updated) };
  }
  for (const r of catRows) {
    const section = sectionForToolType(r.t as CatalogTool["toolType"]);
    const counts = taxonomyCounts[section].categoryCounts;
    counts[r.c] = (counts[r.c] ?? 0) + Number(r.n);
  }
  groupKeys.forEach(([id, slug], i) => {
    taxonomyCounts[id].groupCounts[slug] = Number(groupRow?.[`g${i}`] ?? 0);
  });

  const facets: Facets = {
    taxonomyCounts,
    catalogTotal: total,
    officialCount: official,
    communityCount: community,
    unverifiedCount: unverified,
    metricCoverage,
    loadedAt: Date.now(),
  };
  return facets;
}

function buildWhere(query: DirectoryQuery): SQL {
  const conditions: SQL[] = [PUBLISHED];
  const types = query.section
    ? MARKETLY_SECTIONS[query.section].toolTypes
    : MARKETLY_SECTION_ORDER.flatMap((id) => MARKETLY_SECTIONS[id].toolTypes);
  conditions.push(sql`tool_type = ANY(${typeArray(types)})`);

  if (query.section && query.category) {
    conditions.push(sql`marketly_categories @> ${textArray([query.category])}`);
  } else if (query.section && query.group) {
    const g = MARKETLY_SECTIONS[query.section].groups.find((x) => x.slug === query.group);
    conditions.push(g ? sql`marketly_categories && ${textArray(g.categories)}` : sql`false`);
  }
  const q = query.q?.trim().slice(0, MAX_SEARCH_QUERY_LENGTH);
  if (q) {
    const like = `%${escapeLikePattern(q)}%`;
    conditions.push(sql`(
      search_vector @@ websearch_to_tsquery('english', ${q})
      OR name ILIKE ${like} OR tagline ILIKE ${like} OR coalesce(publisher_name, '') ILIKE ${like}
    )`);
  }
  if (query.origin !== "all") conditions.push(sql`publisher_verification = ${query.origin}`);
  if (query.difficulty !== "all") conditions.push(sql`difficulty = ${query.difficulty}::difficulty_level`);
  if (query.surface !== "all") {
    conditions.push(sql`EXISTS (
      SELECT 1 FROM tool_compatibility tc
      WHERE tc.tool_id = tools.id AND tc.surface = ${query.surface}::compatibility_surface AND tc.status = 'supported'
    )`);
  }
  return sql.join(conditions, sql` AND `);
}

const ORDER_BY: Record<MarketlySort, SQL> = {
  quality: sql`atlas_score DESC, name ASC, id ASC`,
  installed: sql`install_count DESC NULLS LAST, atlas_score DESC, name ASC, id ASC`,
  popular: sql`github_stars DESC NULLS LAST, install_count DESC NULLS LAST, bookmark_count DESC, atlas_score DESC, name ASC, id ASC`,
  recent: sql`coalesce(discovered_at, created_at) DESC, atlas_score DESC, name ASC, id ASC`,
  updated: sql`upstream_updated_at DESC NULLS LAST, atlas_score DESC, name ASC, id ASC`,
};

export async function queryDirectorySql(query: DirectoryQuery): Promise<DirectoryResult> {
  const facets = await loadFacets();
  const types = query.section
    ? MARKETLY_SECTIONS[query.section].toolTypes
    : MARKETLY_SECTION_ORDER.flatMap((id) => MARKETLY_SECTIONS[id].toolTypes);
  const coverage = types.reduce(
    (acc, t) => {
      const c = facets.metricCoverage[t];
      if (c) {
        acc.installs += c.installs;
        acc.stars += c.stars;
        acc.updated += c.updated;
      }
      return acc;
    },
    { installs: 0, stars: 0, updated: 0 },
  );
  const sortAvailability: Record<MarketlySort, boolean> = {
    quality: true,
    installed: coverage.installs > 0,
    popular: coverage.stars > 0 || coverage.installs > 0,
    recent: true,
    updated: coverage.updated > 0,
  };
  const sort = sortAvailability[query.sort] ? query.sort : "quality";

  const where = buildWhere(query);
  const pageSlugs = async (p: number) =>
    ((await db.execute(sql`
      SELECT slug FROM tools WHERE ${where}
      ORDER BY ${ORDER_BY[sort]}
      LIMIT ${MARKETLY_PAGE_SIZE} OFFSET ${(p - 1) * MARKETLY_PAGE_SIZE}
    `)) as unknown as Array<{ slug: string }>).map((r) => r.slug);

  // Count and page run concurrently for the requested page. Only an out-of-range page
  // (rare: stale links) needs a second query for the clamped last page.
  const requestedPage = Math.max(1, query.page);
  const [countRows, requestedSlugs] = await Promise.all([
    db.execute(sql`SELECT count(*)::int AS n FROM tools WHERE ${where}`) as unknown as Promise<
      Array<{ n: number }>
    >,
    pageSlugs(requestedPage),
  ]);
  const totalCount = countRows[0].n;
  const totalPages = Math.max(1, Math.ceil(totalCount / MARKETLY_PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const slugs = page === requestedPage ? requestedSlugs : await pageSlugs(page);

  let entries: MarketlyEntry[] = [];
  if (slugs.length > 0) {
    // Reuse the catalogue hydration (compatibility, tags, versions) and keep SQL order.
    const { tools, dbConnected } = await listPublishedTools({ slugs, limit: slugs.length, withCount: false });
    if (!dbConnected) throw new Error("catalogue hydration fell back to snapshot");
    const bySlug = new Map(tools.map((t) => [t.slug, t]));
    entries = slugs
      .map((s) => bySlug.get(s))
      .filter((t): t is CatalogTool => Boolean(t))
      .map((tool) => ({
        tool,
        section: sectionForToolType(tool.toolType),
        categories: tool.marketlyCategories.map((slug) => ({ slug, score: 0, matchedTerms: [] })),
        metrics: deriveMetrics(tool),
        score: tool.atlasScore,
      }));
  }

  return {
    entries,
    totalCount,
    page,
    totalPages,
    taxonomyCounts: facets.taxonomyCounts,
    catalogTotal: facets.catalogTotal,
    officialCount: facets.officialCount,
    communityCount: facets.communityCount,
    sortAvailability,
    dbConnected: true,
    truncated: false,
  };
}

/** Connection-level failures (fall back to the snapshot); anything else is a bug and is logged. */
function isConnectionFailure(err: unknown): boolean {
  for (let e: unknown = err, depth = 0; e && depth < 4; depth++) {
    const code = (e as { code?: unknown }).code;
    if (typeof code === "string") {
      if (["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "CONNECT_TIMEOUT", "EAI_AGAIN"].includes(code)) return true;
      if (code.startsWith("08") || code === "28P01" || code === "3D000" || code === "57P03") return true;
    }
    e = (e as { cause?: unknown }).cause;
  }
  return false;
}

export async function queryDirectory(query: DirectoryQuery): Promise<DirectoryResult> {
  try {
    return await queryDirectorySql(query);
  } catch (err) {
    if (!isConnectionFailure(err)) {
      console.error("[marketly] SQL directory query failed; serving snapshot", err);
    }
    return queryDirectoryInMemory(query);
  }
}

export interface MarketplaceCounts {
  bySection: Record<MarketlySectionId, number>;
  official: number;
  community: number;
  unverified: number;
  total: number;
  dbConnected: boolean;
}

/** Live catalogue counts (database is the source of truth; snapshot only if it is down). */
export async function getMarketplaceCounts(): Promise<MarketplaceCounts> {
  try {
    const f = await loadFacets();
    return {
      bySection: Object.fromEntries(
        MARKETLY_SECTION_ORDER.map((id) => [id, f.taxonomyCounts[id].total]),
      ) as Record<MarketlySectionId, number>,
      official: f.officialCount,
      community: f.communityCount,
      unverified: f.unverifiedCount,
      total: f.catalogTotal,
      dbConnected: true,
    };
  } catch {
    const r = await queryDirectoryInMemory({
      section: null, group: null, category: null, q: "", sort: "quality",
      origin: "all", difficulty: "all", surface: "all", page: 1,
    });
    return {
      bySection: Object.fromEntries(
        MARKETLY_SECTION_ORDER.map((id) => [id, r.taxonomyCounts[id].total]),
      ) as Record<MarketlySectionId, number>,
      official: r.officialCount,
      community: r.communityCount,
      unverified: Math.max(0, r.catalogTotal - r.officialCount - r.communityCount),
      total: r.catalogTotal,
      dbConnected: false,
    };
  }
}
