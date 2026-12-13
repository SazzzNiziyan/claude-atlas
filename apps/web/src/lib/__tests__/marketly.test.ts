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
import { clearMarketlyCache, queryDirectory } from "@/lib/marketly/directory";
import { deriveMetrics } from "@/lib/marketly/metrics";
import {
  buildMarketlyHref,
  headingFor,
  parseMarketlySearchParams,
  resolveMarketlyPath,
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
    expect(parseMarketlySearchParams({ sort: "DROP TABLE", origin: "x", page: "-4" })).toEqual({
      q: "",
      sort: "quality",
      origin: "all",
      page: 1,
    });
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
    expect(getTrustInfo(makeTool({ originKind: "user_submitted" })).level).toBe("submitted");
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

describe("Marketly directory queries", () => {
  beforeEach(() => clearMarketlyCache());

  it("returns only resources of the selected section", async () => {
    const r = await queryDirectory({ section: "mcp", sort: "quality", origin: "all", page: 1 });
    expect(r.entries.map((e) => e.tool.toolType)).toEqual(["mcp", "mcp"]);
    expect(r.sectionTotal).toBe(2);
  });

  it("filters by nested category and by group", async () => {
    const cat = await queryDirectory({ section: "skills", group: "code", category: "databases", sort: "quality", origin: "all", page: 1 });
    expect(cat.entries.map((e) => e.tool.slug)).toEqual(["pg-skill"]);
    const grp = await queryDirectory({ section: "skills", group: "code", sort: "quality", origin: "all", page: 1 });
    expect(grp.entries.map((e) => e.tool.slug).sort()).toEqual(["pg-skill", "react-skill"]);
  });

  it("searches and filters by publisher origin", async () => {
    const q = await queryDirectory({ section: "skills", q: "postgres", sort: "quality", origin: "all", page: 1 });
    expect(q.entries.map((e) => e.tool.slug)).toEqual(["pg-skill"]);
    const off = await queryDirectory({ section: "skills", sort: "quality", origin: "official", page: 1 });
    expect(off.entries.every((e) => e.tool.isOfficial)).toBe(true);
  });

  it("disables sorts without reliable data and falls back to quality", async () => {
    const skills = await queryDirectory({ section: "skills", sort: "installed", origin: "all", page: 1 });
    expect(skills.sortAvailability).toMatchObject({ installed: false, popular: false, updated: false, quality: true });
    const mcp = await queryDirectory({ section: "mcp", sort: "installed", origin: "all", page: 1 });
    expect(mcp.sortAvailability.installed).toBe(true);
    expect(mcp.entries[0].tool.slug).toBe("pg-mcp");
  });

  it("clamps out-of-range pages", async () => {
    const r = await queryDirectory({ section: "others", sort: "quality", origin: "all", page: 999 });
    expect(r.page).toBe(1);
    expect(r.totalCount).toBe(2);
  });
});
