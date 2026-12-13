/**
 * Shared marketplace query layer for /marketly/{section} and /discover.
 *
 * Each section is loaded once (bounded by SECTION_ROW_CAP), classified and ranked
 * in memory, and cached for CACHE_TTL_MS. Both entry points call queryDirectory(),
 * so categories, counts, filters and ordering are identical across them.
 * Scale note: past a few thousand rows per section, persist the classification
 * and score in the database and filter/sort in SQL instead.
 */
import { listPublishedTools, MAX_SEARCH_QUERY_LENGTH, type CatalogTool } from "@/lib/catalog";
import { classifyTool, type CategoryMatch } from "@/lib/marketly/classify";
import { deriveMetrics, type ResourceMetrics } from "@/lib/marketly/metrics";
import type { MarketlyState, MarketlySort } from "@/lib/marketly/params";
import { computeAtlasScore } from "@/lib/marketly/ranking";
import {
  MARKETLY_SECTIONS,
  MARKETLY_SECTION_ORDER,
  type MarketlySectionId,
} from "@/lib/marketly/taxonomy";

export const MARKETLY_PAGE_SIZE = 24;
export const SECTION_ROW_CAP = 5_000;
const CACHE_TTL_MS = 60_000;
/** Snapshot (DB-unavailable) reads are cached briefly so a recovered database is picked up quickly. */
const FALLBACK_CACHE_TTL_MS = 15_000;

export interface MarketlyEntry {
  tool: CatalogTool;
  section: MarketlySectionId;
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

export interface SectionCounts {
  total: number;
  groupCounts: Record<string, number>;
  categoryCounts: Record<string, number>;
}

const cache = new Map<MarketlySectionId, SectionSnapshot>();

export function toMarketlyEntry(tool: CatalogTool): MarketlyEntry {
  const { section, matches } = classifyTool(tool);
  return {
    tool,
    section,
    categories: matches,
    metrics: deriveMetrics(tool),
    score: computeAtlasScore(tool).score,
  };
}

export async function loadSection(sectionId: MarketlySectionId): Promise<SectionSnapshot> {
  const hit = cache.get(sectionId);
  if (hit && Date.now() - hit.loadedAt < (hit.dbConnected ? CACHE_TTL_MS : FALLBACK_CACHE_TTL_MS)) return hit;

  const { tools, dbConnected } = await listPublishedTools({
    toolTypes: MARKETLY_SECTIONS[sectionId].toolTypes,
    sort: "popular",
    limit: SECTION_ROW_CAP,
  });
  const truncated = tools.length >= SECTION_ROW_CAP;
  if (truncated) {
    console.warn(`[marketly] section "${sectionId}" reached the ${SECTION_ROW_CAP}-row cap; results are incomplete.`);
  }
  const snapshot: SectionSnapshot = { entries: tools.map(toMarketlyEntry), dbConnected, loadedAt: Date.now(), truncated };
  cache.set(sectionId, snapshot);
  return snapshot;
}

/** Test helper. */
export function clearMarketlyCache(): void {
  cache.clear();
}

function countSection(sectionId: MarketlySectionId, entries: MarketlyEntry[]): SectionCounts {
  const section = MARKETLY_SECTIONS[sectionId];
  const categoryCounts: Record<string, number> = {};
  for (const e of entries) {
    for (const c of e.categories) categoryCounts[c.slug] = (categoryCounts[c.slug] ?? 0) + 1;
  }
  const groupCounts: Record<string, number> = {};
  for (const g of section.groups) {
    groupCounts[g.slug] = entries.filter((e) => e.categories.some((c) => g.categories.includes(c.slug))).length;
  }
  return { total: entries.length, groupCounts, categoryCounts };
}

export type DirectoryQuery = Omit<MarketlyState, "page"> & { page: number };

export interface DirectoryResult {
  entries: MarketlyEntry[];
  totalCount: number;
  page: number;
  totalPages: number;
  /** Unfiltered taxonomy counts for every section (sidebar). */
  taxonomyCounts: Record<MarketlySectionId, SectionCounts>;
  catalogTotal: number;
  officialCount: number;
  communityCount: number;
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

function matchesOrigin(entry: MarketlyEntry, origin: MarketlyState["origin"]): boolean {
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
  const snapshots = await Promise.all(MARKETLY_SECTION_ORDER.map((id) => loadSection(id)));
  const bySection = Object.fromEntries(
    MARKETLY_SECTION_ORDER.map((id, i) => [id, snapshots[i]]),
  ) as Record<MarketlySectionId, SectionSnapshot>;

  const taxonomyCounts = Object.fromEntries(
    MARKETLY_SECTION_ORDER.map((id) => [id, countSection(id, bySection[id].entries)]),
  ) as Record<MarketlySectionId, SectionCounts>;

  const scope = query.section ? bySection[query.section].entries : snapshots.flatMap((s) => s.entries);

  let filtered = scope;
  if (query.section && query.category) {
    filtered = filtered.filter((e) => e.categories.some((c) => c.slug === query.category));
  } else if (query.section && query.group) {
    const g = MARKETLY_SECTIONS[query.section].groups.find((x) => x.slug === query.group);
    filtered = g ? filtered.filter((e) => e.categories.some((c) => g.categories.includes(c.slug))) : [];
  }
  const q = query.q?.trim().toLowerCase().slice(0, MAX_SEARCH_QUERY_LENGTH);
  if (q) filtered = filtered.filter((e) => matchesQuery(e, q));
  filtered = filtered.filter((e) => matchesOrigin(e, query.origin));
  if (query.difficulty !== "all") filtered = filtered.filter((e) => e.tool.difficulty === query.difficulty);
  if (query.surface !== "all") {
    filtered = filtered.filter((e) =>
      e.tool.compatibility.some((c) => c.surface === query.surface && c.status === "supported"),
    );
  }

  const sortAvailability: Record<MarketlySort, boolean> = {
    quality: true,
    installed: scope.some((e) => e.metrics.installs !== null),
    popular: scope.some((e) => e.metrics.githubStars !== null || e.metrics.installs !== null),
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
    taxonomyCounts,
    catalogTotal: snapshots.reduce((sum, s) => sum + s.entries.length, 0),
    officialCount: snapshots.reduce((sum, s) => sum + s.entries.filter((e) => e.tool.isOfficial).length, 0),
    communityCount: snapshots.reduce((sum, s) => sum + s.entries.filter((e) => !e.tool.isOfficial).length, 0),
    sortAvailability,
    dbConnected: snapshots.every((s) => s.dbConnected),
    truncated: snapshots.some((s) => s.truncated),
  };
}
