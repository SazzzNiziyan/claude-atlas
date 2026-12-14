import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Newspaper, PlayCircle, Search, Tag } from "lucide-react";
import { auth } from "@/auth";
import { RelatedContentSection } from "@/components/discovery/RelatedContentSection";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { Badge, Card } from "@/components/ui/primitives";
import { ArticleCardSkeleton } from "@/components/ui/skeletons";
import { BLOG_CATEGORIES, listPublishedArticles } from "@/lib/blog";
import { listPublishedTools } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "AI News & Engineering Blog — Claude Atlas",
  description:
    "Original technical analyses, AI industry updates, MCP architecture guides, and verified developer briefings across Claude, OpenAI, Gemini, and open-source AI.",
  path: "/blog",
});

function BlogArticlesSkeleton() {
  return (
    <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading blog articles">
      {Array.from({ length: 6 }).map((_, i) => (
        <ArticleCardSkeleton key={i} />
      ))}
    </div>
  );
}

export default async function BlogHomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Learn", href: "/learn" },
          { label: "AI News & Blog" },
        ]}
        backLink={{ label: "Back to Learn", href: "/learn" }}
        badge={
          <>
            <Newspaper className="mr-1 inline h-3 w-3" aria-hidden="true" />
            Learn · Editorial &amp; AI Newsroom
          </>
        }
        title="AI News, Engineering Briefings & Analysis"
        description="Original technical explanations, architecture deep dives, and verified industry updates with transparent source attribution."
        actions={
          <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form method="GET" role="search" className="flex w-full max-w-md items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                <input
                  type="search"
                  name="q"
                  defaultValue={q}
                  placeholder="Search articles, MCP, RAG, security..."
                  aria-label="Search blog articles"
                  className="h-10 w-full rounded-xl border border-edge-strong bg-elevated pr-3 pl-9 text-sm text-ink placeholder:text-ink-subtle focus:border-terracotta focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-10 items-center rounded-xl bg-terracotta px-4 text-xs font-semibold text-accent-on-solid hover:bg-terracotta-dark cursor-pointer"
              >
                Search
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/learn"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-xs font-medium text-ink hover:bg-muted"
              >
                Courses &amp; Academy
              </Link>
              <Link
                href="/videos"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-xs font-medium text-ink hover:bg-muted"
              >
                <PlayCircle className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                YouTube Learning Hub
              </Link>
            </div>
          </div>
        }
        belowActions={
          <nav aria-label="Blog categories" className="flex flex-wrap gap-2">
            {BLOG_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/blog/category/${cat.slug}`}
                className="rounded-full border border-edge bg-elevated px-3 py-1 text-xs font-medium text-ink-muted transition hover:border-terracotta hover:text-ink"
              >
                {cat.name}
              </Link>
            ))}
          </nav>
        }
        sectionNav="learn"
      />

      {/* Keep search form & hero mounted outside keyed Suspense so query updates only reload results */}
      <Suspense key={q} fallback={<BlogArticlesSkeleton />}>
        <BlogArticlesContent q={q} />
      </Suspense>
    </div>
  );
}

async function BlogArticlesContent({ q }: { q: string }) {
  const [session, articles, { tools }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listPublishedArticles({ q, limit: 30 }),
    listPublishedTools({ sort: "popular", limit: 6, withCount: false }),
    getRelatedVideosForTopic(["claude", "mcp", "agent", "rag"], { limit: 3 }),
  ]);

  const featured = articles.filter((a) => a.isFeatured).slice(0, 3);
  const latest = articles;

  return (
    <>

      {/* Featured Stories */}
      {!q.trim() && featured.length > 0 && (
        <section className="mt-10" aria-labelledby="featured-stories-heading">
          <h2 id="featured-stories-heading" className="font-editorial text-2xl font-semibold text-ink">
            Featured Technical Stories
          </h2>
          <div className="mt-4 grid gap-5 lg:grid-cols-3">
            {featured.map((art) => (
              <Link key={art.slug} href={`/blog/${art.slug}`} className="block h-full">
                <Card variant="interactive" className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="terracotta">{art.categoryName}</Badge>
                      <span className="text-[11px] text-ink-subtle">
                        {new Date(art.publishedAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <h3 className="font-editorial mt-3 text-xl font-semibold text-ink">
                      {art.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-muted">
                      {art.summary}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-edge pt-3 text-xs">
                    <span className="text-ink-subtle">{art.authorName}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-accent-text">
                      Read article <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Latest Articles */}
      <section className="mt-12" aria-labelledby="latest-articles-heading">
        <h2 id="latest-articles-heading" className="font-editorial text-2xl font-semibold text-ink">
          {q.trim() ? `Articles matching "${q.trim()}" (${latest.length})` : "Latest Articles & Briefings"}
        </h2>

        {latest.length === 0 ? (
          <Card className="mt-4 p-8 text-center">
            <p className="text-sm font-medium text-ink">No published articles match your query.</p>
            <Link href="/blog" className="mt-2 inline-block text-xs font-semibold text-accent-text hover:underline">
              Reset search
            </Link>
          </Card>
        ) : (
          <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {latest.map((art) => (
              <Card key={art.slug} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Link href={`/blog/category/${art.categorySlug}`}>
                      <Badge tone="neutral">{art.categoryName}</Badge>
                    </Link>
                    <span className="flex items-center gap-1 text-[11px] text-ink-subtle">
                      <Calendar className="h-3 w-3" />
                      {new Date(art.publishedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>

                  <Link href={`/blog/${art.slug}`}>
                    <h3 className="font-editorial mt-3 text-lg font-semibold text-ink hover:text-accent-text">
                      {art.title}
                    </h3>
                  </Link>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {art.summary}
                  </p>

                  {art.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {art.tags.slice(0, 3).map((tag) => (
                        <Link
                          key={tag}
                          href={`/blog/tag/${encodeURIComponent(tag)}`}
                          className="inline-flex items-center gap-1 rounded bg-surface-secondary px-2 py-0.5 text-[10px] text-ink-subtle hover:text-ink"
                        >
                          <Tag className="h-2.5 w-2.5" /> {tag}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-edge pt-3 text-xs">
                  <Link
                    href={`/blog/author/${art.authorSlug}`}
                    className="text-ink-subtle hover:text-ink hover:underline"
                  >
                    {art.authorName}
                  </Link>
                  <Link
                    href={`/blog/${art.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-accent-text hover:underline"
                  >
                    Read <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <div className="mt-14">
        <RelatedContentSection
          title="Related Marketly Resources & YouTube Tutorials"
          tools={tools.slice(0, 3)}
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>
    </>
  );
}
