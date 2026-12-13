import { listPublishedTools, MAX_SEARCH_QUERY_LENGTH, type CatalogTool } from "@/lib/catalog";
import { classifyTool, type CategoryMatch } from "@/lib/marketly/classify";
import { deriveMetrics, type ResourceMetrics } from "@/lib/marketly/metrics";
import { computeAtlasScore } from "@/lib/marketly/ranking";
import {
  MARKETLY_SECTIONS,
  type MarketlySectionId,
} from "@/lib/marketly/taxonomy";
import type { MarketlyOrigin, MarketlySort } from "@/lib/marketly/params";

export const MARKETLY_PAGE_SIZE = 24;

/**
 * Upper bound on rows loaded for one section. Sections are classified and ranked
 * in memory (see ARCHITECTURE note in the final report); past this size the
 * classification and score should be persisted in the database instead.
 */
export const SECTION_ROW_CAP = 5_000;
const CACHE_TTL_MS = 60_000;

export interface MarketlyEntry {
  tool: CatalogTool;
  categories: CategoryMatch[];
  metrics: ResourceMetrics;
  score: number;
}

interface SectionSnapshot {
  entries: MarketlyEntry[];
  dbConnected: boolean;
  loadedAt: number;
  truncated: boolean;
}

const cache = new Map<MarketlySectionId, SectionSnapshot>();

export function toMarketlyEntry(tool: CatalogTool): MarketlyEntry {
  return {
    tool,
    categories: classifyTool(tool).matches,
    metrics: deriveMetrics(tool),
    score: computeAtlasScore(tool).score,
  };
}

export async function loadSection(sectionId: MarketlySectionId): Promise<SectionSnapshot> {
  const hit = cache.get(sectionId);
  if (hit && Date.now() - hit.loadedAt < CACHE_TTL_MS) return hit;

  const section = MARKETLY_SECTIONS[sectionId];
  const { tools, dbConnected } = await listPublishedTools({
    toolTypes: section.toolTypes,
    sort: "popular",
    limit: SECTION_ROW_CAP,
  });
  const truncated = tools.length >= SECTION_ROW_CAP;
  if (truncated) {
    console.warn(`[marketly] section "${sectionId}" reached the ${SECTION_ROW_CAP}-row cap; results are incomplete.`);
  }
  const snapshot: SectionSnapshot = {
    entries: tools.map(toMarketlyEntry),
    dbConnected,
    loadedAt: Date.now(),
    truncated,
  };
  // Only cache healthy DB reads so a recovered database is picked up immediately.
  if (dbConnected) cache.set(sectionId, snapshot);
  return snapshot;
}

/** Test helper. */
export function clearMarketlyCache(): void {
  cache.clear();
}

export interface DirectoryQuery {
  section: MarketlySectionId;
  group?: string | null;
  category?: string | null;
  q?: string;
  sort: MarketlySort;
  origin: MarketlyOrigin;
  page: number;
}

export interface DirectoryResult {
  entries: MarketlyEntry[];
  totalCount: number;
  page: number;
  totalPages: number;
  sectionTotal: number;
  categoryCounts: Record<string, number>;
  groupCounts: Record<string, number>;
  sortAvailability: Record<MarketlySort, boolean>;
  dbConnected: boolean;
  truncated: boolean;
}

function matchesQuery(entry: MarketlyEntry, q: string): boolean {
  const t = entry.tool;
  return (
    t.name.toLowerCase().includes(q) ||
    t.tagline.toLowerCase().includes(q) ||
    t.description.toLowerCase().includes(q) ||
    (t.sourceName?.toLowerCase().includes(q) ?? false) ||
    t.tags.some((tag) => tag.toLowerCase().includes(q))
  );
}

function matchesOrigin(entry: MarketlyEntry, origin: MarketlyOrigin): boolean {
  if (origin === "official") return entry.tool.isOfficial;
  if (origin === "submitted") return entry.tool.originKind === "user_submitted";
  if (origin === "community") return !entry.tool.isOfficial && entry.tool.originKind !== "user_submitted";
  return true;
}

const byName = (a: MarketlyEntry, b: MarketlyEntry) => a.tool.name.localeCompare(b.tool.name);

export function sortEntries(entries: MarketlyEntry[], sort: MarketlySort): MarketlyEntry[] {
  const list = [...entries];
  switch (sort) {
    case "installed":
      return list.sort(
        (a, b) => (b.metrics.installs ?? -1) - (a.metrics.installs ?? -1) || b.score - a.score || byName(a, b),
      );
    case "popular":
      return list.sort(
        (a, b) =>
          (b.metrics.githubStars ?? -1) - (a.metrics.githubStars ?? -1) ||
          (b.metrics.installs ?? -1) - (a.metrics.installs ?? -1) ||
          b.tool.bookmarkCount - a.tool.bookmarkCount ||
          b.score - a.score ||
          byName(a, b),
      );
    case "recent":
      return list.sort(
        (a, b) => (b.tool.addedAt ?? "").localeCompare(a.tool.addedAt ?? "") || b.score - a.score || byName(a, b),
      );
    case "quality":
    case "updated": // No upstream update dates are synced yet; the UI disables this option.
    default:
      return list.sort((a, b) => b.score - a.score || byName(a, b));
  }
}

export async function queryDirectory(query: DirectoryQuery): Promise<DirectoryResult> {
  const section = MARKETLY_SECTIONS[query.section];
  const snapshot = await loadSection(query.section);
  const all = snapshot.entries;

  const categoryCounts: Record<string, number> = {};
  for (const e of all) {
    for (const c of e.categories) categoryCounts[c.slug] = (categoryCounts[c.slug] ?? 0) + 1;
  }
  const groupCounts: Record<string, number> = {};
  for (const g of section.groups) {
    groupCounts[g.slug] = all.filter((e) => e.categories.some((c) => g.categories.includes(c.slug))).length;
  }

  let filtered = all;
  if (query.category) {
    filtered = filtered.filter((e) => e.categories.some((c) => c.slug === query.category));
  } else if (query.group) {
    const g = section.groups.find((x) => x.slug === query.group);
    filtered = g ? filtered.filter((e) => e.categories.some((c) => g.categories.includes(c.slug))) : [];
  }
  const q = query.q?.trim().toLowerCase().slice(0, MAX_SEARCH_QUERY_LENGTH);
  if (q) filtered = filtered.filter((e) => matchesQuery(e, q));
  filtered = filtered.filter((e) => matchesOrigin(e, query.origin));

  const sortAvailability: Record<MarketlySort, boolean> = {
    quality: true,
    installed: all.some((e) => e.metrics.installs !== null),
    popular: all.some((e) => e.metrics.githubStars !== null || e.metrics.installs !== null),
    recent: true,
    updated: false,
  };
  const effectiveSort = sortAvailability[query.sort] ? query.sort : "quality";
  const sorted = sortEntries(filtered, effectiveSort);

  const totalCount = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / MARKETLY_PAGE_SIZE));
  const page = Math.min(Math.max(1, query.page), totalPages);
  const start = (page - 1) * MARKETLY_PAGE_SIZE;

  return {
    entries: sorted.slice(start, start + MARKETLY_PAGE_SIZE),
    totalCount,
    page,
    totalPages,
    sectionTotal: all.length,
    categoryCounts,
    groupCounts,
    sortAvailability,
    dbConnected: snapshot.dbConnected,
    truncated: snapshot.truncated,
  };
}
