import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CatalogTool } from "@/lib/catalog";

function makeTool(overrides: Partial<CatalogTool>): CatalogTool {
  return {
    id: overrides.slug ?? "t",
    slug: "tool",
    name: "Tool",
    toolType: "skill",
    tagline: "",
    description: "",
    categoryName: "Skills",
    categorySlug: "claude-skills",
    websiteUrl: null,
    officialUrl: "https://example.com/tool",
    repoUrl: null,
    docsUrl: null,
    pricingModel: "open_source",
    verificationStatus: "verified",
    publicationStatus: "published",
    isFeatured: false,
    isOfficial: false,
    originKind: "community",
    licenseSpdx: null,
    difficulty: "beginner",
    prerequisites: [],
    permissionsNotes: null,
    examples: [],
    popularityScore: 0,
    availabilityStatus: "available",
    sourceName: "Claude-Marketplace.com",
    sourceBaseUrl: "https://claude-marketplace.com",
    verifiedAt: "2026-12-12T00:00:00Z",
    addedAt: "2026-12-12T00:00:00Z",
    installCommand: null,
    configSnippet: null,
    averageRating: "0.00",
    ratingCount: 0,
    bookmarkCount: 0,
    evidenceSummary: null,
    latestVersion: null,
    compatibility: [],
    tags: [],
    imageUrl: null,
    publisherName: null,
    publisherUrl: null,
    publisherAvatarUrl: null,
    githubStars: null,
    installCount: null,
    installCountSource: null,
    upstreamUpdatedAt: null,
    publisherVerification: overrides.isOfficial ? "official" : overrides.originKind === "user_submitted" ? "unverified" : "community",
    verificationEvidence: [],
    marketlyCategories: [],
    atlasScore: 0,
    ...overrides,
  };
}

const FIXTURES: CatalogTool[] = [
  makeTool({ slug: "react-skill", name: "React Patterns", toolType: "skill", description: "Next.js and React component patterns.", tags: ["skill"] }),
  makeTool({ slug: "pg-skill", name: "Postgres Tuning", toolType: "skill", description: "Tune PostgreSQL queries.", isOfficial: true, originKind: "official_anthropic", sourceName: "GitHub: anthropics/skills" }),
  makeTool({ slug: "mystery-skill", name: "Yuanbao", toolType: "skill", description: ">" }),
  makeTool({ slug: "pg-mcp", name: "Postgres MCP", toolType: "mcp", description: "Query a PostgreSQL database.", popularityScore: 5000, sourceName: "Smithery MCP Registry" }),
  makeTool({ slug: "fs-mcp", name: "Filesystem", toolType: "mcp", description: "Secure file operations for AI agents.", tags: ["mcp"], popularityScore: 900, sourceName: "ClaudeMarket.ai" }),
  makeTool({ slug: "fe-plugin", name: "frontend-design", toolType: "plugin", description: "Frontend UI work with Tailwind.", tags: ["plugin", "development"] }),
  makeTool({ slug: "conn", name: "Slack Connector", toolType: "connector", description: "Connect Slack." }),
  makeTool({ slug: "docs", name: "Messages API", toolType: "documentation", description: "API reference." }),
];

vi.mock("@/lib/catalog", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/catalog")>();
  return {
    ...actual,
    listPublishedTools: vi.fn(async (filters?: { toolTypes?: string[] }) => {
      const tools = FIXTURES.filter((t) => !filters?.toolTypes || filters.toolTypes.includes(t.toolType));
      return { tools, totalCount: tools.length, page: 1, totalPages: 1, dbConnected: true };
    }),
  };
});

import { classifyTool, UNCATEGORIZED } from "@/lib/marketly/classify";
import { clearMarketlyCache, queryDirectoryInMemory as queryDirectory } from "@/lib/marketly/directory-memory";
import { deriveMetrics } from "@/lib/marketly/metrics";
import {
  buildMarketlyHref,
  buildMarketplaceHref,
  DEFAULT_STATE,
  headingFor,
  parseDiscoverState,
  parseMarketlySearchParams,
  resolveMarketlyPath,
  type MarketlyState,
} from "@/lib/marketly/params";
import { computeAtlasScore, RANKING_WEIGHTS } from "@/lib/marketly/ranking";
import {
  getCategoryInfo,
  MARKETLY_SECTION_ORDER,
  MARKETLY_SECTIONS,
} from "@/lib/marketly/taxonomy";
import { getTrustInfo } from "@/lib/marketly/trust";

describe("Marketly taxonomy", () => {
  it("has exactly four primary sections in order", () => {
    expect(MARKETLY_SECTION_ORDER).toEqual(["skills", "mcp", "plugins", "others"]);
    expect(MARKETLY_SECTION_ORDER.map((id) => MARKETLY_SECTIONS[id].label)).toEqual([
      "Skills",
      "MCP Servers",
      "Plugins",
      "Others",
    ]);
  });

  it("gives each section its own taxonomy whose categories all resolve", () => {
    const signatures = new Set<string>();
    for (const id of MARKETLY_SECTION_ORDER) {
      const section = MARKETLY_SECTIONS[id];
      const slugs = section.groups.flatMap((g) => g.categories);
      expect(new Set(slugs).size).toBe(slugs.length); // no category in two groups
      expect(new Set(section.groups.map((g) => g.slug)).size).toBe(section.groups.length);
      for (const slug of slugs) expect(getCategoryInfo(section, slug)).not.toBeNull();
      signatures.add(slugs.join(","));
    }
    expect(signatures.size).toBe(4);
  });

  it("covers every tool type exactly once across sections", () => {
    const types = MARKETLY_SECTION_ORDER.flatMap((id) => MARKETLY_SECTIONS[id].toolTypes);
    expect(new Set(types).size).toBe(types.length);
    expect(types).toEqual(expect.arrayContaining(["skill", "mcp", "plugin", "connector", "documentation", "sdk"]));
  });
});

describe("Marketly classification", () => {
  it("classifies by keywords and keeps resources within their section", () => {
    const r = classifyTool(FIXTURES[0]);
    expect(r.section).toBe("skills");
    expect(r.matches[0].slug).toBe("frontend-ui");
  });

  it("does not form phrases across adjacent tags", () => {
    const r = classifyTool(makeTool({ toolType: "plugin", name: "x", tags: ["plugin", "development"] }));
    expect(r.matches.map((m) => m.slug)).not.toContain("skill-plugin-building");
    expect(r.matches.map((m) => m.slug)).toContain("developer-tools"); // upstream category tag alias
  });

  it("ignores generic 'AI agents' boilerplate in descriptions", () => {
    const r = classifyTool(FIXTURES[4]);
    expect(r.matches.map((m) => m.slug)).not.toContain("ai-agents-llm-apps");
  });

  it("puts unmatched resources in 'Not yet categorized' instead of guessing", () => {
    expect(classifyTool(FIXTURES[2]).matches).toEqual([{ slug: UNCATEGORIZED, score: 0, matchedTerms: [] }]);
  });

  it("classifies Others strictly by resource type", () => {
    expect(classifyTool(FIXTURES[6]).matches[0].slug).toBe("connectors");
    expect(classifyTool(FIXTURES[7]).matches[0].slug).toBe("documentation");
  });
});

describe("Marketly URL model", () => {
  it("resolves section, group and nested category paths", () => {
    expect(resolveMarketlyPath("plugins", [])?.group).toBeNull();
    const cat = resolveMarketlyPath("plugins", ["code", "frontend-ui"]);
    expect(cat?.group?.label).toBe("Code");
    expect(cat?.category?.label).toBe("Frontend & UI Code");
    expect(headingFor(cat!)).toEqual({
      title: "Frontend & UI Code Plugins",
      description: expect.stringContaining("frontend engineering, React, Next.js"),
    });
  });

  it("rejects unknown, mismatched or extra segments", () => {
    expect(resolveMarketlyPath("plugins", ["nope"])).toBeNull();
    expect(resolveMarketlyPath("plugins", ["code", "python"])).toBeNull(); // python is a Skills-only category
    expect(resolveMarketlyPath("skills", ["code", "frontend-ui", "x"])).toBeNull();
    expect(resolveMarketlyPath("mcp", ["quality", "frontend-ui"])).toBeNull();
  });

  it("builds hrefs that round-trip and reset defaults", () => {
    expect(buildMarketlyHref({ section: "plugins", category: "frontend-ui" })).toBe("/marketly/plugins/code/frontend-ui");
    expect(buildMarketlyHref({ section: "skills", q: " react ", sort: "quality", origin: "all", page: 1 })).toBe(
      "/marketly/skills?q=react",
    );
    expect(buildMarketlyHref({ section: "mcp", sort: "installed", page: 3 })).toBe("/marketly/mcp?sort=installed&page=3");
  });

  it("parses search params defensively", () => {
    expect(parseMarketlySearchParams({ sort: "DROP TABLE", origin: "x", page: "-4", surface: "<x>" })).toEqual({
      q: "",
      sort: "quality",
      origin: "all",
      difficulty: "all",
      surface: "all",
      page: 1,
    });
    expect(parseMarketlySearchParams({ sort: "rating" }).sort).toBe("quality"); // legacy /discover value
    expect(parseMarketlySearchParams({ q: "a".repeat(500), page: "99999999" }).q).toHaveLength(200);
    expect(parseMarketlySearchParams({ page: "99999999" }).page).toBe(10_000);
  });
});

describe("Marketly metrics, trust and ranking", () => {
  it("labels metrics by source and never shows unknown-source numbers", () => {
    expect(deriveMetrics(FIXTURES[3])).toMatchObject({ installs: 5000, githubStars: null, installsLabel: "Smithery uses" });
    expect(deriveMetrics(FIXTURES[4])).toMatchObject({ githubStars: 900, installs: null });
    expect(deriveMetrics(makeTool({ popularityScore: 42, sourceName: "Unknown Source" }))).toMatchObject({
      githubStars: null,
      installs: null,
    });
  });

  it("distinguishes official, community and member-submitted resources", () => {
    expect(getTrustInfo(FIXTURES[1]).level).toBe("official");
    expect(getTrustInfo(FIXTURES[0]).level).toBe("community");
    const submitted = getTrustInfo(makeTool({ originKind: "user_submitted" }));
    expect(submitted.level).toBe("unverified");
    expect(submitted.label).toBe("Member submission");
    // Official status is never inferred from popularity.
    expect(getTrustInfo(makeTool({ githubStars: 999_999, installCount: 5_000_000 })).level).toBe("community");
  });

  it("uses weights that sum to 100 and excludes signals without data", () => {
    const total = Object.values(RANKING_WEIGHTS).reduce((s, w) => s + w.weight, 0);
    expect(total).toBe(100);
    expect(RANKING_WEIGHTS.maintenance.weight).toBe(0);
    expect(RANKING_WEIGHTS.securityReview.weight).toBe(0);
    const result = computeAtlasScore(FIXTURES[0]);
    const pop = result.breakdown.find((b) => b.key === "popularity")!;
    expect(pop.available).toBe(false);
    expect(pop.points).toBe(0);
  });

  it("is deterministic and explainable", () => {
    const a = computeAtlasScore(FIXTURES[1]);
    expect(computeAtlasScore(FIXTURES[1])).toEqual(a);
    const sum = a.breakdown.reduce((s, b) => s + b.weight * b.signal, 0);
    expect(a.score).toBe(Math.round(sum));
    expect(a.score).toBeGreaterThan(computeAtlasScore(FIXTURES[0]).score); // official > community, all else similar
  });
});

describe("Browse All (/discover) URL state", () => {
  it("parses section, group and category query parameters", () => {
    expect(parseDiscoverState({ section: "plugins" })).toMatchObject({ section: "plugins", group: null, category: null });
    expect(parseDiscoverState({ section: "plugins", group: "code" })).toMatchObject({ group: "code", category: null });
    expect(parseDiscoverState({ section: "plugins", group: "code", category: "frontend-ui" })).toMatchObject({
      section: "plugins",
      group: "code",
      category: "frontend-ui",
    });
    // A category alone implies its group.
    expect(parseDiscoverState({ section: "plugins", category: "frontend-ui" })).toMatchObject({ group: "code" });
    expect(parseDiscoverState({})).toMatchObject({ section: null });
  });

  it("maps legacy ?type= links to the matching section", () => {
    expect(parseDiscoverState({ type: "mcp" })).toMatchObject({ section: "mcp", category: null });
    expect(parseDiscoverState({ type: "documentation" })).toMatchObject({
      section: "others",
      group: "learning",
      category: "documentation",
    });
  });

  it("rejects invalid or mismatched taxonomy parameters", () => {
    expect(parseDiscoverState({ section: "nope" })).toBeNull();
    expect(parseDiscoverState({ section: "plugins", group: "languages" })).toBeNull(); // Skills-only group
    expect(parseDiscoverState({ section: "plugins", group: "code", category: "python" })).toBeNull();
    expect(parseDiscoverState({ group: "code" })).toBeNull(); // group without section
    expect(parseDiscoverState({ type: "bogus" })).toBeNull();
  });

  it("builds equivalent URLs for both entry points", () => {
    const state = { section: "plugins" as const, group: "code", category: "frontend-ui", sort: "popular" as const };
    expect(buildMarketplaceHref("discover", state)).toBe(
      "/discover?section=plugins&group=code&category=frontend-ui&sort=popular",
    );
    expect(buildMarketplaceHref("marketly", state)).toBe("/marketly/plugins/code/frontend-ui?sort=popular");
    expect(buildMarketplaceHref("discover", {})).toBe("/discover");
    // Round trip: the /discover URL parses back to the same taxonomy state.
    const url = new URL(buildMarketplaceHref("discover", state), "https://x.test");
    expect(parseDiscoverState(Object.fromEntries(url.searchParams))).toMatchObject(state);
  });
});

const query = (overrides: Partial<MarketlyState>): MarketlyState => ({ ...DEFAULT_STATE, ...overrides });

describe("Marketly directory queries (shared by /marketly and /discover)", () => {
  beforeEach(() => clearMarketlyCache());

  it("returns only resources of the selected section", async () => {
    const r = await queryDirectory(query({ section: "mcp" }));
    expect(r.entries.map((e) => e.tool.toolType)).toEqual(["mcp", "mcp"]);
    expect(r.taxonomyCounts.mcp.total).toBe(2);
  });

  it("returns every section when no section is selected", async () => {
    const r = await queryDirectory(query({ section: null }));
    expect(r.totalCount).toBe(FIXTURES.length);
    expect(r.catalogTotal).toBe(FIXTURES.length);
    const sum = Object.values(r.taxonomyCounts).reduce((n, c) => n + c.total, 0);
    expect(sum).toBe(FIXTURES.length);
  });

  it("filters by nested category and by group", async () => {
    const cat = await queryDirectory(query({ section: "skills", group: "code", category: "databases" }));
    expect(cat.entries.map((e) => e.tool.slug)).toEqual(["pg-skill"]);
    const grp = await queryDirectory(query({ section: "skills", group: "code" }));
    expect(grp.entries.map((e) => e.tool.slug).sort()).toEqual(["pg-skill", "react-skill"]);
    expect(grp.totalCount).toBe(grp.taxonomyCounts.skills.groupCounts.code);
  });

  it("never drops a resource from a category it matches", async () => {
    const { listPublishedTools } = await import("@/lib/catalog");
    const multi = makeTool({
      slug: "multi",
      name: "Everything",
      toolType: "plugin",
      description:
        "React frontend, Postgres database, Docker deploy, Sentry monitoring, security scanning, Slack messaging, Stripe payments and Figma design.",
    });
    vi.mocked(listPublishedTools).mockImplementation(async (f?: { toolTypes?: string[] }) => {
      const tools = [...FIXTURES, multi].filter((t) => !f?.toolTypes || f.toolTypes.includes(t.toolType));
      return { tools, totalCount: tools.length, page: 1, totalPages: 1, dbConnected: true };
    });
    clearMarketlyCache();
    const matched = classifyTool(multi).matches.map((m) => m.slug);
    expect(matched.length).toBeGreaterThan(4);
    for (const category of matched) {
      const r = await queryDirectory(query({ section: "plugins", category, group: null }));
      expect(r.entries.map((e) => e.tool.slug)).toContain("multi");
      expect(r.totalCount).toBe(r.taxonomyCounts.plugins.categoryCounts[category]);
    }
  });

  it("searches and filters by publisher, difficulty and surface", async () => {
    const q = await queryDirectory(query({ section: "skills", q: "postgres" }));
    expect(q.entries.map((e) => e.tool.slug)).toEqual(["pg-skill"]);
    const off = await queryDirectory(query({ section: "skills", origin: "official" }));
    expect(off.entries.map((e) => e.tool.slug)).toEqual(["pg-skill"]);
    const unv = await queryDirectory(query({ section: null, origin: "unverified" }));
    expect(unv.totalCount).toBe(0);
    const adv = await queryDirectory(query({ section: null, difficulty: "advanced" }));
    expect(adv.totalCount).toBe(0);
    const surf = await queryDirectory(query({ section: null, surface: "claude_code" }));
    expect(surf.totalCount).toBe(0);
  });

  it("disables sorts without reliable data and falls back to quality", async () => {
    const skills = await queryDirectory(query({ section: "skills", sort: "installed" }));
    expect(skills.sortAvailability).toMatchObject({ installed: false, popular: false, quality: true });
    const mcp = await queryDirectory(query({ section: "mcp", sort: "installed" }));
    expect(mcp.sortAvailability.installed).toBe(true);
    expect(mcp.entries[0].tool.slug).toBe("pg-mcp");
  });

  it("clamps out-of-range pages", async () => {
    const r = await queryDirectory(query({ section: "others", page: 999 }));
    expect(r.page).toBe(1);
    expect(r.totalCount).toBe(2);
  });
});
