import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { Badge, Card } from "@/components/ui/primitives";
import { listPublishedArticles } from "@/lib/blog";
import { buildMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tag = decodeURIComponent(slug);
  return buildMetadata({
    title: `Tag: ${tag} — Claude Atlas Blog`,
    description: `Articles and technical explainers tagged "${tag}" on Claude Atlas.`,
    path: `/blog/tag/${slug}`,
  });
}

export default async function BlogTagPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tag = decodeURIComponent(slug);
  const articles = await listPublishedArticles({ tag });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Learn", href: "/learn" },
          { label: "AI News & Blog", href: "/blog" },
          { label: `Tag: ${tag}` },
        ]}
        backLink={{ label: "Back to AI News & Blog", href: "/blog" }}
        badge="Blog Tag"
        title={`#${tag}`}
        description={`Articles and technical briefings tagged "${tag}" in the AI News & Blog section.`}
        sectionNav="learn"
      />

      {articles.length === 0 ? (
        <Card className="mt-8 p-8 text-center">
          <p className="text-sm text-ink-muted">No published articles tagged #{tag} yet.</p>
          <Link href="/blog" className="mt-2 inline-block text-xs font-semibold text-accent-text hover:underline">
            Back to Blog
          </Link>
        </Card>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((art) => (
            <Link key={art.slug} href={`/blog/${art.slug}`} className="block h-full">
              <Card variant="interactive" className="flex h-full flex-col justify-between p-5">
                <div>
                  <Badge tone="neutral">{art.categoryName}</Badge>
                  <h2 className="font-editorial mt-3 text-xl font-semibold text-ink">{art.title}</h2>
                  <p className="mt-2 line-clamp-3 text-xs text-ink-muted">{art.summary}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent-text">
                  Read article <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
