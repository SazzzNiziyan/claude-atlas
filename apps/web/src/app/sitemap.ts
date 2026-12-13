import type { MetadataRoute } from "next";
import { BLOG_CATEGORIES, listPublishedArticles } from "@/lib/blog";
import { AUTOMATION_BLUEPRINTS } from "@/lib/automation-blueprints";
import { BUILD_DISCIPLINES } from "@/lib/build-disciplines";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";
import { CREATIVE_CATEGORIES } from "@/lib/creative-studio";
import { listAllCreativeWorkflowPaths } from "@/lib/creative-workflows";
import { buildMarketlyHref } from "@/lib/marketly/params";
import { MARKETLY_SECTIONS, MARKETLY_SECTION_ORDER } from "@/lib/marketly/taxonomy";
import { CLAUDE_PRODUCTS } from "@/lib/products";
import { buildCanonicalUrl } from "@/lib/seo";
import { listPublishedVideos, listVideoLearningPaths } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: buildCanonicalUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: buildCanonicalUrl("/marketly"), lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: buildCanonicalUrl("/assistant"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: buildCanonicalUrl("/discover"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: buildCanonicalUrl("/learn"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: buildCanonicalUrl("/build"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: buildCanonicalUrl("/build/claude-code"), lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: buildCanonicalUrl("/build/automation"), lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: buildCanonicalUrl("/creative-studio"), lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: buildCanonicalUrl("/videos"), lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: buildCanonicalUrl("/videos/learning-paths"), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: buildCanonicalUrl("/blog"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: buildCanonicalUrl("/community"), lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: buildCanonicalUrl("/community/pulse"), lastModified: now, changeFrequency: "daily", priority: 0.75 },
    { url: buildCanonicalUrl("/products"), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: buildCanonicalUrl("/about"), lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: buildCanonicalUrl("/editorial-policy"), lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: buildCanonicalUrl("/methodology"), lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: buildCanonicalUrl("/verification-policy"), lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: buildCanonicalUrl("/contact"), lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  // Marketly sections, category groups and categories (static taxonomy).
  const marketlyEntries: MetadataRoute.Sitemap = MARKETLY_SECTION_ORDER.flatMap((sectionId) => {
    const section = MARKETLY_SECTIONS[sectionId];
    return [
      { url: buildCanonicalUrl(`/marketly/${sectionId}`), lastModified: now, changeFrequency: "daily" as const, priority: 0.9 },
      ...section.groups.flatMap((g) => [
        { url: buildCanonicalUrl(buildMarketlyHref({ section: sectionId, group: g.slug })), lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 },
        ...g.categories
          .filter((c) => c !== "uncategorized")
          .map((c) => ({
            url: buildCanonicalUrl(buildMarketlyHref({ section: sectionId, group: g.slug, category: c })),
            lastModified: now,
            changeFrequency: "weekly" as const,
            priority: 0.7,
          })),
      ]),
    ];
  });

  const [{ tools }, { tutorials }, { videos }, paths, articles] = await Promise.all([
    listPublishedTools({ limit: 500 }),
    listTutorialsMetadata(),
    listPublishedVideos({ sort: "recent" }),
    listVideoLearningPaths(),
    listPublishedArticles({ limit: 100 }),
  ]);

  const toolEntries: MetadataRoute.Sitemap = tools.map((t) => ({
    url: buildCanonicalUrl(`/discover/${t.slug}`),
    lastModified: t.verifiedAt ? new Date(t.verifiedAt) : now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const tutorialEntries: MetadataRoute.Sitemap = tutorials.map((tut) => ({
    url: buildCanonicalUrl(`/learn/${tut.slug}`),
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const videoEntries: MetadataRoute.Sitemap = videos.map((v) => ({
    url: buildCanonicalUrl(`/videos/${v.slug}`),
    lastModified: v.publishedAt ? new Date(v.publishedAt) : now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const articleEntries: MetadataRoute.Sitemap = articles.map((a) => ({
    url: buildCanonicalUrl(`/blog/${a.slug}`),
    lastModified: new Date(a.updatedAt || a.publishedAt),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const blogCatEntries: MetadataRoute.Sitemap = BLOG_CATEGORIES.map((c) => ({
    url: buildCanonicalUrl(`/blog/category/${c.slug}`),
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const buildEntries: MetadataRoute.Sitemap = BUILD_DISCIPLINES.map((d) => ({
    url: buildCanonicalUrl(d.href),
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const automationBlueprintEntries: MetadataRoute.Sitemap = AUTOMATION_BLUEPRINTS.map((bp) => ({
    url: buildCanonicalUrl(`/build/automation/${bp.slug}`),
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const creativeEntries: MetadataRoute.Sitemap = CREATIVE_CATEGORIES.map((c) => ({
    url: buildCanonicalUrl(`/creative-studio/${c.slug}`),
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const productEntries: MetadataRoute.Sitemap = CLAUDE_PRODUCTS.map((p) => ({
    url: buildCanonicalUrl(`/products/${p.slug}`),
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const pathEntries: MetadataRoute.Sitemap = paths.map((p) => ({
    url: buildCanonicalUrl(`/videos/learning-paths#${p.slug}`),
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const creativeWorkflowEntries: MetadataRoute.Sitemap = listAllCreativeWorkflowPaths().map((w) => ({
    url: buildCanonicalUrl(`/creative-studio/${w.categorySlug}/workflows/${w.workflowSlug}`),
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  return [
    ...staticRoutes,
    ...marketlyEntries,
    ...buildEntries,
    ...automationBlueprintEntries,
    ...creativeEntries,
    ...creativeWorkflowEntries,
    ...productEntries,
    ...blogCatEntries,
    ...articleEntries,
    ...tutorialEntries,
    ...videoEntries,
    ...pathEntries,
    ...toolEntries,
  ];
}
