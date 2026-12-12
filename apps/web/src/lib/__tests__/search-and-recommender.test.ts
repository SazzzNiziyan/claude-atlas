import { describe, expect, it } from "vitest";
import {
  AUTOMATION_DISCIPLINES,
  BUILD_DISCIPLINES,
  CLAUDE_CODE_COURSES,
  CLAUDE_CODE_WORKFLOWS,
  enrichStagesWithMarketly,
} from "@/lib/build-disciplines";
import { recommendCoursesForQuery } from "@/lib/course-recommender";
import { executeGlobalSearch } from "@/lib/global-search";
import type { CatalogTool } from "@/lib/catalog";

describe("Build Disciplines & Claude Code Curriculum", () => {
  it("orders 10 Build disciplines with Creative Studio featured at #2", () => {
    expect(BUILD_DISCIPLINES).toHaveLength(10);
    expect(BUILD_DISCIPLINES[0].slug).toBe("claude-code");
    expect(BUILD_DISCIPLINES[1].slug).toBe("creative-studio");
    expect(BUILD_DISCIPLINES[1].featured).toBe(true);
    // No Build card redirects to Marketly / Discover
    for (const disc of BUILD_DISCIPLINES) {
      expect(disc.href).not.toMatch(/^\/(discover|marketly)/);
    }
  });

  it("provides 3 Claude Code courses and 3 x 10-stage practical workflows", () => {
    expect(CLAUDE_CODE_COURSES).toHaveLength(3);
    expect(CLAUDE_CODE_WORKFLOWS).toHaveLength(3);
    for (const wf of CLAUDE_CODE_WORKFLOWS) {
      expect(wf.stages).toHaveLength(10);
    }
  });

  it("includes 11 Automation disciplines with 9-stage n8n customer support graph", () => {
    expect(AUTOMATION_DISCIPLINES).toHaveLength(11);
    expect(AUTOMATION_DISCIPLINES[0].id).toBe("n8n-workflows");
    expect(AUTOMATION_DISCIPLINES[0].stages).toHaveLength(9);
  });

  it("enriches stages cleanly from real catalog tools without fabricating missing items", () => {
    const sampleTools = [
      {
        id: "t1",
        slug: "blender-mcp",
        name: "Blender MCP",
        tagline: "Control Blender 3D scenes via MCP",
        description: "MCP server for Blender",
        toolType: "mcp",
        categorySlug: "creative-production",
        categoryName: "Creative Production",
        officialUrl: "https://github.com/ahujasid/blender-mcp",
        websiteUrl: null,
        repoUrl: "https://github.com/ahujasid/blender-mcp",
        docsUrl: null,
        installCommand: "uvx blender-mcp",
        pricingModel: "open-source",
        difficulty: "intermediate",
        isOfficial: false,
        isFeatured: true,
        verificationStatus: "verified",
        popularityScore: 95,
        ratingAverage: 4.8,
        ratingCount: 10,
        lastVerifiedAt: null,
        sourceName: "GitHub",
        tags: ["blender", "mcp", "3d"],
      },
    ];

    const enriched = enrichStagesWithMarketly(
      [
        {
          id: "s1",
          title: "Blender Scene Setup",
          role: "Connect Blender MCP",
          modelRecommendation: "Claude Sonnet",
          toolsAndSkills: ["Blender MCP"],
          promptFocus: "Use metric coordinates",
          qualityGate: "Scene renders cleanly",
          marketlyQuery: "blender",
        },
        {
          id: "s2",
          title: "Unmatched Stage",
          role: "Custom step",
          modelRecommendation: "Claude",
          toolsAndSkills: ["zzz-nonexistent-tool-xyz"],
          promptFocus: "None",
          qualityGate: "Pass",
          marketlyQuery: "zzz-nonexistent-tool-xyz",
        },
      ],
      sampleTools as unknown as CatalogTool[],
    );

    expect(enriched[0].matchedResources?.length).toBe(1);
    expect(enriched[0].matchedResources?.[0].slug).toBe("blender-mcp");
    expect(enriched[1].matchedResources).toEqual([]);
  });
});

describe("Unified Global Search & Learn Course Recommender", () => {
  it("groups Blender queries across Creative Studio and Build without fabricating hits", async () => {
    const res = await executeGlobalSearch({ q: "Blender", category: "all", limit: 20 });
    expect(res.query).toBe("Blender");
    expect(res.totalCount).toBeGreaterThan(0);
    const categories = res.groups.map((g) => g.category);
    expect(categories).toContain("creative");
  });

  it("recommends a beginner AI agent learning path and prerequisites without inventing fake courses", async () => {
    const rec = await recommendCoursesForQuery(
      "I am a beginner and want to build an AI agent using Claude.",
    );
    expect(rec.estimatedLevel).toBe("beginner");
    expect(rec.prerequisites.length).toBeGreaterThan(0);
    expect(rec.recommendedLearningPath).not.toBeNull();
    expect(rec.groundingMode).toBe("deterministic_catalog");
  });
});
