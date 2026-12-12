import { describe, expect, it } from "vitest";
import {
  BLOG_CATEGORIES,
  extractTocHeadings,
  isValidPublicHttpUrl,
  listPublishedArticles,
} from "@/lib/blog";
import { isSafeSocialPostUrl, listApprovedPulsePosts } from "@/lib/pulse";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildVideoObjectJsonLd,
  buildWebSiteJsonLd,
} from "@/lib/seo";
import { recommendVideosAndContentForQuery } from "@/lib/videos";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

describe("Phase 1: Hybrid YouTube & Content Recommendation", () => {
  it("resolves natural-language coding agent + GitHub repository intent across videos, tutorials, paths, and tools", async () => {
    const rec = await recommendVideosAndContentForQuery(
      "I want to build an AI coding agent that understands my GitHub repository.",
    );
    expect(rec.expandedConcepts.length).toBeGreaterThan(0);
    expect(rec.tools.length).toBeGreaterThan(0);
    expect(rec.videos.length + rec.tutorials.length + rec.learningPaths.length).toBeGreaterThan(0);
  });
});

describe("Phase 3: AI News & Blog Platform", () => {
  it("defines all 12 required AI news/blog categories and valid published articles", async () => {
    expect(BLOG_CATEGORIES).toHaveLength(12);
    const articles = await listPublishedArticles();
    expect(articles.length).toBeGreaterThanOrEqual(6);
    const first = articles[0];
    expect(extractTocHeadings(first.bodyMarkdown).length).toBeGreaterThan(0);
  });

  it("blocks SSRF / non-HTTPS news source URLs", () => {
    expect(isValidPublicHttpUrl("https://www.anthropic.com/news")).toBe(true);
    expect(isValidPublicHttpUrl("http://www.anthropic.com/news")).toBe(false);
    expect(isValidPublicHttpUrl("https://127.0.0.1/feed")).toBe(false);
    expect(isValidPublicHttpUrl("https://169.254.169.254/latest/meta-data")).toBe(false);
  });
});

describe("Phase 4: AI Community Pulse", () => {
  it("lists moderated pulse posts with editorial context and rejects untrusted social URLs", async () => {
    const posts = await listApprovedPulsePosts();
    expect(posts.length).toBeGreaterThan(0);
    for (const p of posts) {
      expect(p.editorialContext.length).toBeGreaterThan(10);
      expect(isSafeSocialPostUrl(p.originalUrl)).toBe(true);
    }
    expect(isSafeSocialPostUrl("https://evil.example.com/post")).toBe(false);
    expect(isSafeSocialPostUrl("http://x.com/AnthropicAI")).toBe(false);
  });
});

describe("Phase 5 & 6: Traditional SEO & GEO", () => {
  it("generates valid JSON-LD schemas without fabricated fields", () => {
    expect(buildOrganizationJsonLd()["@type"]).toBe("Organization");
    expect(buildWebSiteJsonLd().potentialAction["@type"]).toBe("SearchAction");
    expect(
      buildArticleJsonLd({
        title: "Test",
        description: "Desc",
        path: "/blog/test",
        authorName: "Editorial",
        publishedAt: "2026-12-01T00:00:00Z",
        isTechArticle: true,
      })["@type"],
    ).toBe("TechArticle");
    expect(
      buildVideoObjectJsonLd({
        title: "Video",
        description: "Desc",
        path: "/videos/v",
        thumbnailUrl: "https://i.ytimg.com/vi/12345678901/hqdefault.jpg",
        publishedAt: null,
        channelName: "Anthropic",
      })["@type"],
    ).toBe("VideoObject");
    expect(buildBreadcrumbJsonLd([{ name: "Home", path: "/" }]).itemListElement).toHaveLength(1);
  });

  it("excludes private/admin routes in robots.txt and includes public sections in sitemap.xml", async () => {
    const r = robots();
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rule.disallow).toContain("/admin");
    expect(rule.disallow).toContain("/dashboard");

    const sm = await sitemap();
    const urls = sm.map((entry) => entry.url);
    expect(urls.some((u) => u.endsWith("/blog"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/marketly"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/community/pulse"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/about"))).toBe(true);
    expect(urls.some((u) => u.includes("/admin"))).toBe(false);
  });
});
