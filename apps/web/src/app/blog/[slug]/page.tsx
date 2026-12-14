import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, ExternalLink, Share2, Tag, User } from "lucide-react";
import { auth } from "@/auth";
import { RelatedContentSection } from "@/components/discovery/RelatedContentSection";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import {
  extractTocHeadings,
  getArticleBySlug,
  listPublishedArticles,
} from "@/lib/blog";
import { listPublishedTools } from "@/lib/catalog";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  buildMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) {
    return buildMetadata({
      title: "Article Not Found — Claude Atlas",
      description: "Requested article could not be found.",
      path: `/blog/${slug}`,
      noIndex: true,
    });
  }
  return buildMetadata({
    title: `${article.title} — Claude Atlas Blog`,
    description: article.seoDescription,
    path: `/blog/${article.slug}`,
    type: "article",
    publishedTime: article.publishedAt,
    modifiedTime: article.updatedAt,
    authors: [article.authorName],
  });
}

export default async function BlogArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();

  const [session, allArticles, { tools: allTools }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listPublishedArticles({ limit: 20 }),
    listPublishedTools({ sort: "popular", limit: 100, withCount: false }),
    getRelatedVideosForTopic(article.relatedVideoKeywords, { limit: 3 }),
  ]);

  const toc = extractTocHeadings(article.bodyMarkdown);
  const relatedArticles = allArticles
    .filter((a) => a.slug !== article.slug && (a.categorySlug === article.categorySlug || a.tags.some((t) => article.tags.includes(t))))
    .slice(0, 3);
  const relatedTools = allTools
    .filter((t) =>
      article.relatedToolKeywords.some((kw) =>
        `${t.name} ${t.tagline} ${t.tags.join(" ")}`.toLowerCase().includes(kw.toLowerCase()),
      ),
    )
    .slice(0, 3);

  const canonicalUrl = buildCanonicalUrl(`/blog/${article.slug}`);
  const articleJsonLd = buildArticleJsonLd({
    title: article.title,
    description: article.seoDescription,
    path: `/blog/${article.slug}`,
    authorName: article.authorName,
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    isTechArticle: true,
  });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Learn", path: "/learn" },
    { name: "AI News & Blog", path: "/blog" },
    { name: article.categoryName, path: `/blog/category/${article.categorySlug}` },
    { name: article.title },
  ]);

  const sections = article.bodyMarkdown
    .split(/^##\s+/m)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 [&>nav]:mb-0">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Learn", href: "/learn" },
            { label: "AI News & Blog", href: "/blog" },
            { label: article.categoryName, href: `/blog/category/${article.categorySlug}` },
            { label: article.title },
          ]}
        />
        <Link
          href="/blog"
          aria-label="Back to AI News & Blog"
          className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-edge-strong hover:bg-surface-hover hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
          Back to AI News &amp; Blog
        </Link>
      </div>

      <article className="mt-4">
        <header className="border-b border-edge pb-8">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/blog/category/${article.categorySlug}`}>
              <Badge tone="terracotta">{article.categoryName}</Badge>
            </Link>
            <Badge tone="neutral">
              {article.reportingKind === "sourced_summary"
                ? "Sourced Summary"
                : article.reportingKind === "technical_explainer"
                  ? "Technical Explainer"
                  : "Original Analysis"}
            </Badge>
          </div>

          <h1 className="font-editorial mt-4 text-3xl font-semibold leading-tight text-ink sm:text-5xl">
            {article.title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-ink-muted">{article.summary}</p>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-subtle">
            <Link
              href={`/blog/author/${article.authorSlug}`}
              className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-accent-text"
            >
              <User className="h-3.5 w-3.5" />
              {article.authorName} · {article.authorRole}
            </Link>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Published{" "}
              {new Date(article.publishedAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <span>
              Updated{" "}
              {new Date(article.updatedAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>
        </header>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
          {/* Editorial Body */}
          <div className="min-w-0 space-y-6">
            {sections.map((section, idx) => {
              const [heading, ...rest] = section.split("\n");
              const headingId = heading
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "");
              const paragraphs = rest
                .join("\n")
                .split("\n\n")
                .map((p) => p.trim())
                .filter(Boolean);

              return (
                <section key={idx} id={headingId} className="scroll-mt-24 space-y-3">
                  <h2 className="font-editorial text-2xl font-semibold text-ink">{heading}</h2>
                  {paragraphs.map((p, pIdx) => (
                    <p key={pIdx} className="whitespace-pre-line text-sm leading-7 text-ink-muted">
                      {p}
                    </p>
                  ))}
                </section>
              );
            })}

            {/* Source References */}
            {article.sourceReferences.length > 0 && (
              <Card className="p-5">
                <h2 className="font-editorial text-lg font-semibold text-ink">
                  Source References &amp; Attribution
                </h2>
                <ul className="mt-3 space-y-2 text-xs">
                  {article.sourceReferences.map((ref) => (
                    <li key={ref.url}>
                      <a
                        href={ref.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-accent-text hover:underline"
                      >
                        {ref.label}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {/* Tags & Share */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-edge pt-5">
              <div className="flex flex-wrap gap-1.5">
                {article.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/blog/tag/${encodeURIComponent(tag)}`}
                    className="inline-flex items-center gap-1 rounded-full border border-edge bg-surface px-3 py-1 text-xs text-ink-muted hover:border-terracotta hover:text-ink"
                  >
                    <Tag className="h-3 w-3" /> {tag}
                  </Link>
                ))}
              </div>
              <a
                href={`https://x.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(canonicalUrl)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-terracotta"
              >
                <Share2 className="h-3.5 w-3.5 text-accent-text" /> Share on X
              </a>
            </div>
          </div>

          {/* Sidebar: TOC & Entities */}
          <aside className="space-y-5">
            {toc.length > 0 && (
              <Card className="p-5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Table of Contents
                </h2>
                <ul className="mt-3 space-y-2 text-xs">
                  {toc.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="text-ink-muted transition hover:text-accent-text"
                      >
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {article.entities.length > 0 && (
              <Card className="p-5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Key Entities Covered
                </h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {article.entities.map((ent) => (
                    <Badge key={ent} tone="neutral">
                      {ent}
                    </Badge>
                  ))}
                </div>
              </Card>
            )}
          </aside>
        </div>
      </article>

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <section className="mt-12 border-t border-edge pt-10">
          <h2 className="font-editorial text-2xl font-semibold text-ink">Related Articles</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {relatedArticles.map((rel) => (
              <Link key={rel.slug} href={`/blog/${rel.slug}`} className="block h-full">
                <Card variant="interactive" className="h-full p-5">
                  <Badge tone="neutral">{rel.categoryName}</Badge>
                  <h3 className="font-editorial mt-2.5 text-lg font-semibold text-ink">
                    {rel.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-ink-muted">{rel.summary}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-12">
        <RelatedContentSection
          title="Related Tools & YouTube Tutorials"
          tools={relatedTools}
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>
    </div>
  );
}
