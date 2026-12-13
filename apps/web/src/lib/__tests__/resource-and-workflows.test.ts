import { describe, expect, it } from "vitest";
import type { CatalogTool } from "@/lib/catalog";
import {
  getInteractiveWorkflow,
  listAllCreativeWorkflowPaths,
  listWorkflowSummariesForCategory,
} from "@/lib/creative-workflows";
import {
  buildCompatibilityMatrix,
  buildStructuredDocumentation,
} from "@/lib/resource-documentation";

const SAMPLE_MCP: CatalogTool = {
  id: "tool-1",
  slug: "blender-mcp",
  name: "Blender MCP",
  toolType: "mcp",
  tagline: "Connect Claude to Blender 3D scenes via MCP",
  description: "Community MCP server enabling 3D scene manipulation inside Blender.",
  categoryName: "Creative Production",
  categorySlug: "creative-production",
  websiteUrl: "https://www.mcp-for-blender.com/",
  officialUrl: "https://github.com/ahujasid/blender-mcp",
  repoUrl: "https://github.com/ahujasid/blender-mcp",
  docsUrl: null,
  pricingModel: "open_source",
  verificationStatus: "verified",
  publicationStatus: "published",
  isFeatured: true,
  isOfficial: false,
  originKind: "open_source",
  licenseSpdx: "MIT",
  difficulty: "intermediate",
  prerequisites: ["Blender 4.0+", "Python 3.10+ / uvx"],
  permissionsNotes: "Executes Blender Python scene scripts locally.",
  examples: ["Create a 3-point studio lighting rig in Blender."],
  popularityScore: 95,
  availabilityStatus: "available",
  sourceName: "GitHub",
  sourceBaseUrl: "https://github.com",
  verifiedAt: "2026-12-01T00:00:00Z",
  addedAt: "2026-12-01T00:00:00Z",
  installCommand: "uvx blender-mcp",
  configSnippet: { mcpServers: { blender: { command: "uvx", args: ["blender-mcp"] } } },
  averageRating: "4.80",
  ratingCount: 12,
  bookmarkCount: 40,
  evidenceSummary: "Verified repository and homepage metadata.",
  latestVersion: "1.2.0",
  compatibility: [{ surface: "claude_desktop", status: "supported", notes: "Tested via uvx" }],
  tags: ["blender", "mcp", "3d"],
    imageUrl: null,
    publisherName: null,
    publisherUrl: null,
    publisherAvatarUrl: null,
    githubStars: null,
    installCount: null,
    installCountSource: null,
    upstreamUpdatedAt: null,
    publisherVerification: "community",
    verificationEvidence: [],
    marketlyCategories: [],
    atlasScore: 0,
};

describe("Phase 2 & 3: Rich Resource Documentation & Compatibility Matrix", () => {
  it("builds structured technical documentation tailored to resource type", () => {
    const doc = buildStructuredDocumentation(SAMPLE_MCP);
    expect(doc.overview.whatItIs).toContain("Blender MCP");
    expect(doc.overview.howItWorks).toContain("Model Context Protocol");
    expect(doc.capabilities.length).toBeGreaterThan(0);
    expect(doc.permissionsAndSecurity.shellExecution).toMatch(/local/i);
    expect(doc.documentationReferences.length).toBeGreaterThanOrEqual(2);
  });

  it("keeps unverified platforms explicitly marked unknown rather than supported/unsupported", () => {
    const matrix = buildCompatibilityMatrix(SAMPLE_MCP);
    const desktop = matrix.find((r) => r.platform.toLowerCase().includes("claude desktop"));
    const cursor = matrix.find((r) => r.platform === "Cursor");
    expect(desktop?.status).toBe("supported");
    expect(cursor?.status).toBe("unknown");
  });
});

describe("Phase 6 & 7: Interactive Creative Studio Workflows", () => {
  it("provides 3 clickable workflow summaries and 10-step AI Video Generation workflows", () => {
    const summaries = listWorkflowSummariesForCategory("ai-video-generation");
    expect(summaries).toHaveLength(3);

    const beg = getInteractiveWorkflow(
      "ai-video-generation",
      "60-second-concept-to-video-explainer",
    );
    const inter = getInteractiveWorkflow(
      "ai-video-generation",
      "consistent-multi-scene-storyboard-pipeline",
    );
    const adv = getInteractiveWorkflow(
      "ai-video-generation",
      "programmatic-remotion-ffmpeg-video-factory",
    );

    expect(beg?.steps).toHaveLength(10);
    expect(inter?.steps).toHaveLength(10);
    expect(adv?.steps).toHaveLength(10);
    expect(getInteractiveWorkflow("ai-video-generation", "invalid-slug-xyz")).toBeNull();
    expect(listAllCreativeWorkflowPaths().length).toBeGreaterThanOrEqual(36);
  });
});
