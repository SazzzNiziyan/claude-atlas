import { describe, expect, it } from "vitest";
import { getOriginBadgeLabel, resolveResourceLinks } from "../resource-links";

describe("resolveResourceLinks", () => {
  it("keeps all four independent destinations when distinct", () => {
    const links = resolveResourceLinks({
      toolType: "mcp",
      websiteUrl: "https://blender-mcp.example.com",
      repoUrl: "https://github.com/ahujasid/blender-mcp",
      docsUrl: "https://docs.blender-mcp.example.com",
      officialUrl: "https://claudemarket.ai/mcps/blender-mcp",
    });

    expect(links).toEqual({
      projectWebsite: "https://blender-mcp.example.com",
      sourceRepository: "https://github.com/ahujasid/blender-mcp",
      documentation: "https://docs.blender-mcp.example.com",
      officialResource: "https://claudemarket.ai/mcps/blender-mcp",
    });
  });

  it("suppresses duplicate Official Resource button when officialUrl === repoUrl and omits Project Website when websiteUrl is null", () => {
    const links = resolveResourceLinks({
      toolType: "mcp",
      websiteUrl: null,
      repoUrl: "https://github.com/ahujasid/blender-mcp",
      docsUrl: null,
      officialUrl: "https://github.com/ahujasid/blender-mcp",
    });

    expect(links.projectWebsite).toBeNull();
    expect(links.sourceRepository).toBe("https://github.com/ahujasid/blender-mcp");
    expect(links.documentation).toBeNull();
    expect(links.officialResource).toBeNull();
  });

  it("never treats a GitHub or GitLab repository URL as a Project Website", () => {
    const links = resolveResourceLinks({
      toolType: "mcp",
      websiteUrl: "https://github.com/example/my-mcp",
      repoUrl: "https://github.com/example/my-mcp",
      docsUrl: "https://github.com/example/my-mcp#readme",
      officialUrl: "https://github.com/example/my-mcp/",
    });

    expect(links.projectWebsite).toBeNull();
    expect(links.sourceRepository).toBe("https://github.com/example/my-mcp");
    expect(links.documentation).toBe("https://github.com/example/my-mcp#readme");
    expect(links.officialResource).toBeNull();
  });

  it("suppresses duplicate documentation and officialUrl when matching websiteUrl", () => {
    const links = resolveResourceLinks({
      toolType: "sdk",
      websiteUrl: "https://modelcontextprotocol.io",
      repoUrl: "https://github.com/modelcontextprotocol/python-sdk",
      docsUrl: "https://modelcontextprotocol.io/",
      officialUrl: "https://modelcontextprotocol.io",
    });

    expect(links.projectWebsite).toBe("https://modelcontextprotocol.io");
    expect(links.sourceRepository).toBe("https://github.com/modelcontextprotocol/python-sdk");
    expect(links.documentation).toBeNull();
    expect(links.officialResource).toBeNull();
  });

  it("never labels community or open-source resources as Official", () => {
    expect(getOriginBadgeLabel(false, "open_source")).toBe("Open Source");
    expect(getOriginBadgeLabel(false, "community")).toBe("Community");
    expect(getOriginBadgeLabel(true, "official_anthropic")).toBe("Official Anthropic");
    expect(getOriginBadgeLabel(true, "third_party")).toBe("Official Partner");
  });
});
