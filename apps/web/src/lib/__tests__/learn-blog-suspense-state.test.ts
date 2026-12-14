import * as React from "react";
import { Suspense, createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Vitest's node environment uses classic React.createElement transform for .tsx imports.
(globalThis as unknown as { React?: typeof React }).React = React;

const mockListTutorialsMetadata = vi.fn();
const mockListPublishedTools = vi.fn();
const mockGetRelatedVideosForTopic = vi.fn();
const mockListPublishedArticles = vi.fn();
const mockAuth = vi.fn();

vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/catalog", () => ({
  listTutorialsMetadata: (...args: unknown[]) => mockListTutorialsMetadata(...args),
  listPublishedTools: (...args: unknown[]) => mockListPublishedTools(...args),
}));

vi.mock("@/lib/videos", () => ({
  getRelatedVideosForTopic: (...args: unknown[]) => mockGetRelatedVideosForTopic(...args),
}));

vi.mock("@/lib/blog", () => ({
  BLOG_CATEGORIES: [{ slug: "mcp", name: "MCP" }],
  listPublishedArticles: (...args: unknown[]) => mockListPublishedArticles(...args),
}));

vi.mock("@/components/learn/LearnSearchClient", () => ({
  LearnSearchClient: function MockLearnSearchClient() {
    return null;
  },
}));

vi.mock("@/components/assistant/OpenAssistantButton", () => ({
  OpenAssistantButton: function MockOpenAssistantButton() {
    return null;
  },
}));

vi.mock("@/components/videos/RelatedVideosSection", () => ({
  RelatedVideosSection: function MockRelatedVideosSection() {
    return null;
  },
}));

vi.mock("@/components/discovery/RelatedContentSection", () => ({
  RelatedContentSection: function MockRelatedContentSection() {
    return null;
  },
}));

vi.mock("@/components/layout/SectionHeroBanner", () => ({
  SectionHeroBanner: function MockSectionHeroBanner({
    actions,
    belowActions,
  }: {
    actions?: ReactNode;
    belowActions?: ReactNode;
  }) {
    return createElement("div", { "data-testid": "hero-banner" }, actions, belowActions);
  },
}));

import LearnPage from "@/app/learn/page";
import BlogHomePage from "@/app/blog/page";

interface FoundNode {
  element: ReactElement;
  insideSuspense: boolean;
}

function walkElements(
  node: ReactNode,
  insideSuspense = false,
  acc: FoundNode[] = [],
): FoundNode[] {
  if (!node || typeof node === "boolean" || typeof node === "string" || typeof node === "number") {
    return acc;
  }
  if (Array.isArray(node)) {
    for (const child of node) walkElements(child, insideSuspense, acc);
    return acc;
  }
  if (isValidElement(node)) {
    acc.push({ element: node, insideSuspense });
    const nextInside = insideSuspense || node.type === Suspense;
    const props = node.props as { children?: ReactNode };
    if (props?.children) {
      walkElements(props.children, nextInside, acc);
    }
  }
  return acc;
}

describe("LearnPage & BlogHomePage Suspense state preservation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue(null);
    mockGetRelatedVideosForTopic.mockResolvedValue([]);
    mockListTutorialsMetadata.mockResolvedValue({
      tutorials: [
        {
          slug: "intro-mcp",
          title: "Intro to MCP",
          summary: "Build your first MCP server.",
          contentType: "tutorial",
          difficulty: "beginner",
          estimatedMinutes: 20,
        },
      ],
    });
    mockListPublishedTools.mockResolvedValue({ tools: [] });
    mockListPublishedArticles.mockResolvedValue([
      {
        slug: "mcp-deep-dive",
        title: "MCP Deep Dive",
        summary: "Protocol architecture",
        categoryName: "MCP",
        authorName: "Atlas Editorial",
        authorSlug: "atlas",
        publishedAt: "2026-12-01T00:00:00Z",
        isFeatured: true,
        tags: ["mcp"],
      },
    ]);
  });

  it("keeps LearnSearchClient outside the keyed Suspense boundary across difficulty and type changes", async () => {
    const initialTree = await LearnPage({
      searchParams: Promise.resolve({ difficulty: "all", type: "all" }),
    });
    const difficultyChangedTree = await LearnPage({
      searchParams: Promise.resolve({ difficulty: "beginner", type: "all" }),
    });
    const typeChangedTree = await LearnPage({
      searchParams: Promise.resolve({ difficulty: "beginner", type: "tutorial" }),
    });

    for (const [tree, expectedKey] of [
      [initialTree, "all:all"],
      [difficultyChangedTree, "beginner:all"],
      [typeChangedTree, "beginner:tutorial"],
    ] as const) {
      const nodes = walkElements(tree);
      const searchClients = nodes.filter(
        (n) => typeof n.element.type === "function" && n.element.type.name === "MockLearnSearchClient",
      );
      const suspenses = nodes.filter((n) => n.element.type === Suspense);

      expect(searchClients).toHaveLength(1);
      expect(searchClients[0].insideSuspense).toBe(false);

      expect(suspenses).toHaveLength(1);
      expect(suspenses[0].element.key).toBe(expectedKey);

      const fallbackProps = suspenses[0].element.props as { fallback: ReactNode };
      const fallbackHtml = renderToStaticMarkup(fallbackProps.fallback);
      expect(fallbackHtml).toContain("Loading filtered courses and tutorials");
    }
  });

  it("forwards difficulty and contentType filters to the async Learn catalog child", async () => {
    const tree = await LearnPage({
      searchParams: Promise.resolve({ difficulty: "beginner", type: "tutorial" }),
    });
    const nodes = walkElements(tree);
    const suspenseNode = nodes.find((n) => n.element.type === Suspense);
    expect(suspenseNode).toBeDefined();

    const childEl = (suspenseNode!.element.props as { children: ReactElement }).children;
    const AsyncCatalog = childEl.type as (props: Record<string, unknown>) => Promise<ReactElement>;
    const renderedCatalog = await AsyncCatalog(childEl.props as Record<string, unknown>);
    const html = renderToStaticMarkup(renderedCatalog);

    expect(mockListTutorialsMetadata).toHaveBeenCalledWith({
      difficulty: "beginner",
      contentType: "tutorial",
    });
    expect(mockListPublishedTools).toHaveBeenCalledWith({
      toolType: "course",
      difficulty: "beginner",
      withCount: false,
    });
    expect(html).toContain("Intro to MCP");
    expect(html).toContain("/learn?difficulty=beginner&amp;type=tutorial");
  });

  it("keeps BlogHomePage hero search form outside keyed Suspense and renders article fallback + results", async () => {
    const tree = await BlogHomePage({
      searchParams: Promise.resolve({ q: "mcp" }),
    });
    const nodes = walkElements(tree);

    const heroes = nodes.filter(
      (n) => typeof n.element.type === "function" && n.element.type.name === "MockSectionHeroBanner",
    );
    const suspenses = nodes.filter((n) => n.element.type === Suspense);

    expect(heroes).toHaveLength(1);
    expect(heroes[0].insideSuspense).toBe(false);

    expect(suspenses).toHaveLength(1);
    expect(suspenses[0].element.key).toBe("mcp");

    const fallbackHtml = renderToStaticMarkup(
      (suspenses[0].element.props as { fallback: ReactNode }).fallback,
    );
    expect(fallbackHtml).toContain("Loading blog articles");

    const childEl = (suspenses[0].element.props as { children: ReactElement }).children;
    const AsyncArticles = childEl.type as (props: Record<string, unknown>) => Promise<ReactElement>;
    const renderedArticles = await AsyncArticles(childEl.props as Record<string, unknown>);
    const html = renderToStaticMarkup(renderedArticles);

    expect(mockListPublishedArticles).toHaveBeenCalledWith({ q: "mcp", limit: 30 });
    expect(html).toContain("MCP Deep Dive");
  });
});
