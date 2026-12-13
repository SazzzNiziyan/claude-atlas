/**
 * URL model for Marketly sections (client- and server-safe).
 *
 *   /marketly/{section}                      all resources in a section
 *   /marketly/{section}/{group}              a category group
 *   /marketly/{section}/{group}/{category}   a single category
 *
 * Query string: q, sort, origin, page. Path state survives refreshes and direct
 * navigation because it is entirely in the URL.
 */
import {
  MARKETLY_SECTIONS,
  findGroupForCategory,
  getCategoryInfo,
  type CategoryInfo,
  type CategoryGroup,
  type MarketlySection,
  type MarketlySectionId,
} from "@/lib/marketly/taxonomy";

export const MARKETLY_SORTS = ["quality", "installed", "popular", "recent", "updated"] as const;
export type MarketlySort = (typeof MARKETLY_SORTS)[number];

export const MARKETLY_SORT_LABELS: Record<MarketlySort, string> = {
  quality: "Quality / Featured",
  installed: "Most Installed",
  popular: "Most Popular",
  recent: "Recently Added",
  updated: "Recently Updated",
};

export const MARKETLY_SORT_HINTS: Record<MarketlySort, string> = {
  quality: "Atlas Score: computed from listed metadata (not an external rating).",
  installed: "Registry-reported usage (currently Smithery uses for MCP servers).",
  popular: "GitHub stars where the source reports them, then registry usage and bookmarks.",
  recent: "Date the resource was added to Claude Atlas.",
  updated: "Unavailable: upstream update dates are not synced yet.",
};

export const MARKETLY_ORIGINS = ["all", "official", "community", "submitted"] as const;
export type MarketlyOrigin = (typeof MARKETLY_ORIGINS)[number];

export const MARKETLY_ORIGIN_LABELS: Record<MarketlyOrigin, string> = {
  all: "All publishers",
  official: "Official",
  community: "Community listings",
  submitted: "Member submissions",
};

export interface MarketlyState {
  section: MarketlySectionId;
  group: string | null;
  category: string | null;
  q: string;
  sort: MarketlySort;
  origin: MarketlyOrigin;
  page: number;
}

export interface ResolvedPath {
  section: MarketlySection;
  group: CategoryGroup | null;
  category: CategoryInfo | null;
}

/** Resolve path segments; returns null for any unknown or extra segment (-> 404). */
export function resolveMarketlyPath(sectionId: MarketlySectionId, segments: string[] = []): ResolvedPath | null {
  const section = MARKETLY_SECTIONS[sectionId];
  if (segments.length === 0) return { section, group: null, category: null };
  if (segments.length > 2) return null;
  const group = section.groups.find((g) => g.slug === segments[0]);
  if (!group) return null;
  if (segments.length === 1) return { section, group, category: null };
  if (!group.categories.includes(segments[1])) return null;
  const category = getCategoryInfo(section, segments[1]);
  return category ? { section, group, category } : null;
}

function pick<T extends string>(values: readonly T[], raw: string | undefined, fallback: T): T {
  return raw && (values as readonly string[]).includes(raw) ? (raw as T) : fallback;
}

export function parseMarketlySearchParams(sp: Record<string, string | string[] | undefined>): {
  q: string;
  sort: MarketlySort;
  origin: MarketlyOrigin;
  page: number;
} {
  const one = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const pageNum = Number.parseInt(one("page") ?? "1", 10);
  return {
    q: (one("q") ?? "").trim().slice(0, 200),
    sort: pick(MARKETLY_SORTS, one("sort"), "quality"),
    origin: pick(MARKETLY_ORIGINS, one("origin"), "all"),
    page: Number.isFinite(pageNum) && pageNum > 0 ? Math.min(pageNum, 10_000) : 1,
  };
}

export function buildMarketlyHref(
  state: Pick<MarketlyState, "section"> & Partial<MarketlyState>,
  overrides: Partial<MarketlyState> = {},
): string {
  const s = { ...state, ...overrides };
  let path = `/marketly/${s.section}`;
  if (s.category) {
    const group = s.group ?? findGroupForCategory(MARKETLY_SECTIONS[s.section], s.category)?.slug;
    path += `/${group}/${s.category}`;
  } else if (s.group) {
    path += `/${s.group}`;
  }
  const sp = new URLSearchParams();
  if (s.q?.trim()) sp.set("q", s.q.trim());
  if (s.sort && s.sort !== "quality") sp.set("sort", s.sort);
  if (s.origin && s.origin !== "all") sp.set("origin", s.origin);
  if (s.page && s.page > 1) sp.set("page", String(s.page));
  const qs = sp.toString();
  return qs ? `${path}?${qs}` : path;
}

export function marketlyResourceHref(slug: string): string {
  return `/marketly/${encodeURIComponent(slug)}`;
}

export function headingFor(resolved: ResolvedPath): { title: string; description: string } {
  const { section, group, category } = resolved;
  if (category) {
    return {
      title: `${category.label} ${section.noun}`,
      description: `Discover ${section.noun.toLowerCase()} related to ${category.topic}.`,
    };
  }
  if (group) {
    return {
      title: `${group.label} ${section.noun}`,
      description: `Browse ${section.noun.toLowerCase()} across the ${group.label} categories.`,
    };
  }
  return { title: `All ${section.noun}`, description: section.description };
}
