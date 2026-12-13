/**
 * Unified marketplace URL/state model shared by both entry points (client- and server-safe).
 *
 * Marketly section pages (canonical, path-based):
 *   /marketly/{section}                       all resources in a section
 *   /marketly/{section}/{group}               a category group
 *   /marketly/{section}/{group}/{category}    one category
 *
 * Browse All (query-based, same state):
 *   /discover                                         every section
 *   /discover?section={s}&group={g}&category={c}
 *
 * Shared query parameters: q, sort, origin, difficulty, surface, page.
 * Both forms resolve through resolveMarketlyPath() and queryDirectory(), so counts,
 * classification and results are identical. All state lives in the URL, so direct
 * links, refreshes and back/forward navigation work.
 */
import {
  MARKETLY_SECTIONS,
  TYPE_CATEGORIES,
  findGroupForCategory,
  getCategoryInfo,
  isMarketlySectionId,
  sectionForToolType,
  type CategoryGroup,
  type CategoryInfo,
  type MarketlySection,
  type MarketlySectionId,
} from "@/lib/marketly/taxonomy";
import type { ToolType } from "@/lib/catalog";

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

/** Sort values used by older /discover links. */
const LEGACY_SORTS: Record<string, MarketlySort> = { rating: "quality" };

export const MARKETLY_ORIGINS = ["all", "official", "community", "submitted"] as const;
export type MarketlyOrigin = (typeof MARKETLY_ORIGINS)[number];

export const MARKETLY_ORIGIN_LABELS: Record<MarketlyOrigin, string> = {
  all: "All publishers",
  official: "Official",
  community: "Community listings",
  submitted: "Member submissions",
};

export const DIFFICULTIES = ["all", "beginner", "intermediate", "advanced"] as const;
export type MarketplaceDifficulty = (typeof DIFFICULTIES)[number];

export const SURFACES = ["all", "claude_code", "claude_desktop", "claude_web", "api", "mcp_client", "n8n"] as const;
export type MarketplaceSurface = (typeof SURFACES)[number];

export type MarketplaceMode = "marketly" | "discover";

export interface MarketlyState {
  /** null = every section (Browse All only). */
  section: MarketlySectionId | null;
  group: string | null;
  category: string | null;
  q: string;
  sort: MarketlySort;
  origin: MarketlyOrigin;
  difficulty: MarketplaceDifficulty;
  surface: MarketplaceSurface;
  page: number;
}

export const DEFAULT_STATE: MarketlyState = {
  section: null,
  group: null,
  category: null,
  q: "",
  sort: "quality",
  origin: "all",
  difficulty: "all",
  surface: "all",
  page: 1,
};

export interface ResolvedPath {
  section: MarketlySection;
  group: CategoryGroup | null;
  category: CategoryInfo | null;
}

/** Resolve group/category for a section; null for unknown, mismatched or extra segments (-> 404). */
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

type RawParams = Record<string, string | string[] | undefined>;

function one(sp: RawParams, k: string): string | undefined {
  const v = sp[k];
  return Array.isArray(v) ? v[0] : v;
}

function pick<T extends string>(values: readonly T[], raw: string | undefined, fallback: T): T {
  return raw && (values as readonly string[]).includes(raw) ? (raw as T) : fallback;
}

/** Shared (non-taxonomy) filters. */
export function parseMarketlySearchParams(sp: RawParams): Pick<
  MarketlyState,
  "q" | "sort" | "origin" | "difficulty" | "surface" | "page"
> {
  const rawSort = one(sp, "sort");
  const pageNum = Number.parseInt(one(sp, "page") ?? "1", 10);
  return {
    q: (one(sp, "q") ?? "").trim().slice(0, 200),
    sort: pick(MARKETLY_SORTS, rawSort && LEGACY_SORTS[rawSort] ? LEGACY_SORTS[rawSort] : rawSort, "quality"),
    origin: pick(MARKETLY_ORIGINS, one(sp, "origin"), "all"),
    difficulty: pick(DIFFICULTIES, one(sp, "difficulty"), "all"),
    surface: pick(SURFACES, one(sp, "surface"), "all"),
    page: Number.isFinite(pageNum) && pageNum > 0 ? Math.min(pageNum, 10_000) : 1,
  };
}

/**
 * Parse Browse All (/discover) query state. Returns null when the taxonomy
 * parameters are invalid (-> 404). Supports legacy `?type=` links by mapping the
 * tool type to its section (and, for Others, its type category).
 */
export function parseDiscoverState(sp: RawParams): MarketlyState | null {
  const base = parseMarketlySearchParams(sp);
  let section: MarketlySectionId | null = null;
  let group = one(sp, "group") ?? null;
  let category = one(sp, "category") ?? null;

  const rawSection = one(sp, "section");
  if (rawSection) {
    if (!isMarketlySectionId(rawSection)) return null;
    section = rawSection;
  } else {
    const legacyType = one(sp, "type");
    if (legacyType && legacyType !== "all") {
      const typeCat = Object.values(TYPE_CATEGORIES).find((c) => c.toolTypes.includes(legacyType as ToolType));
      const isKnownType = typeCat || ["skill", "mcp", "plugin"].includes(legacyType);
      if (!isKnownType) return null;
      section = sectionForToolType(legacyType as ToolType);
      if (typeCat && !category) category = typeCat.slug;
    }
  }

  if (!section) {
    if (group || category) return null;
    return { ...base, section: null, group: null, category: null };
  }
  // A category alone implies its group.
  if (category && !group) group = findGroupForCategory(MARKETLY_SECTIONS[section], category)?.slug ?? null;
  const resolved = resolveMarketlyPath(section, [group, category].filter((x): x is string => Boolean(x)));
  if (!resolved || (category && !resolved.category)) return null;
  return {
    ...base,
    section,
    group: resolved.group?.slug ?? null,
    category: resolved.category?.slug ?? null,
  };
}

function appendFilters(sp: URLSearchParams, s: MarketlyState) {
  if (s.q.trim()) sp.set("q", s.q.trim());
  if (s.sort !== "quality") sp.set("sort", s.sort);
  if (s.origin !== "all") sp.set("origin", s.origin);
  if (s.difficulty !== "all") sp.set("difficulty", s.difficulty);
  if (s.surface !== "all") sp.set("surface", s.surface);
  if (s.page > 1) sp.set("page", String(s.page));
}

/** Build a URL for either entry point from (partial) state plus overrides. */
export function buildMarketplaceHref(
  mode: MarketplaceMode,
  state: Partial<MarketlyState>,
  overrides: Partial<MarketlyState> = {},
): string {
  const s: MarketlyState = { ...DEFAULT_STATE, ...state, ...overrides };
  if (s.section && s.category && !s.group) {
    s.group = findGroupForCategory(MARKETLY_SECTIONS[s.section], s.category)?.slug ?? null;
  }
  const sp = new URLSearchParams();

  if (mode === "marketly" && s.section) {
    let path = `/marketly/${s.section}`;
    if (s.group) path += `/${s.group}`;
    if (s.group && s.category) path += `/${s.category}`;
    appendFilters(sp, s);
    const qs = sp.toString();
    return qs ? `${path}?${qs}` : path;
  }

  if (s.section) sp.set("section", s.section);
  if (s.section && s.group) sp.set("group", s.group);
  if (s.section && s.group && s.category) sp.set("category", s.category);
  appendFilters(sp, s);
  const qs = sp.toString();
  return qs ? `/discover?${qs}` : "/discover";
}

/** Canonical (path-based) Marketly URL for a section/group/category. */
export function buildMarketlyHref(
  state: Partial<MarketlyState> & { section: MarketlySectionId },
  overrides: Partial<MarketlyState> = {},
): string {
  return buildMarketplaceHref("marketly", state, overrides);
}

export function marketlyResourceHref(slug: string): string {
  return `/marketly/${encodeURIComponent(slug)}`;
}

export function headingFor(resolved: ResolvedPath | null): { title: string; description: string } {
  if (!resolved) {
    return {
      title: "Browse All Claude Ecosystem Resources",
      description:
        "Every Skill, MCP server, plugin, connector, agent, SDK and documentation resource in the Claude Atlas catalogue.",
    };
  }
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

export function resolveState(state: MarketlyState): ResolvedPath | null {
  if (!state.section) return null;
  return resolveMarketlyPath(state.section, [state.group, state.category].filter((x): x is string => Boolean(x)));
}
