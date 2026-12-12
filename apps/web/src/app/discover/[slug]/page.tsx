import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { InstallationPanel } from "@/components/catalog/InstallationPanel";
import { ResourceCard } from "@/components/catalog/ResourceCard";
import { ResourceDetailHeader } from "@/components/catalog/ResourceDetailHeader";
import { ResourceMetadata } from "@/components/catalog/ResourceMetadata";
import { ToolDetailInteractions } from "@/components/catalog/ToolDetailInteractions";
import { AlertBanner, Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { getToolDetailBySlug, listTutorialsMetadata } from "@/lib/catalog";
import { buildBreadcrumbJsonLd, buildMetadata } from "@/lib/seo";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { tool } = await getToolDetailBySlug(slug);
  if (!tool) {
    return buildMetadata({
      title: "Resource Not Found — Marketly | Claude Atlas",
      description: "Requested Marketly resource could not be found.",
      path: `/discover/${slug}`,
      noIndex: true,
    });
  }
  return buildMetadata({
    title: `${tool.name} (${tool.toolType.toUpperCase()}) — Marketly | Claude Atlas`,
    description: tool.tagline || tool.description.slice(0, 155),
    path: `/discover/${tool.slug}`,
  });
}

export default async function ToolDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth().catch(() => null);
  const { tool, relatedTools, versions, reviewsList, commentsList } =
    await getToolDetailBySlug(slug);

  if (!tool) {
    notFound();
  }

  const videoKeywords = [tool.name, tool.toolType, tool.categoryName, ...tool.tags].filter(
    Boolean,
  );

  const [relatedVideos, { tutorials }] = await Promise.all([
    getRelatedVideosForTopic(videoKeywords, { limit: 3 }),
    listTutorialsMetadata(),
  ]);

  const relatedTutorials = tutorials
    .filter((tut) => {
      const hay = `${tut.title} ${tut.summary}`.toLowerCase();
      return (
        hay.includes(tool.toolType) ||
        hay.includes(tool.name.split(" ")[0]?.toLowerCase() ?? "") ||
        tool.tags.some((tg) => hay.includes(tg))
      );
    })
    .slice(0, 3);

  let initialBookmarked = false;
  if (session?.user?.id) {
    try {
      const bm = await db
        .select({ id: bookmarks.id })
        .from(bookmarks)
        .where(
          and(
            eq(bookmarks.userId, session.user.id),
            eq(bookmarks.toolId, tool.id),
          ),
        )
        .limit(1);
      initialBookmarked = bm.length > 0;
    } catch {
      initialBookmarked = false;
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Marketly", href: "/discover" },
          { label: tool.name },
        ]}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Marketly", path: "/marketly" },
              { name: tool.name },
            ]),
          ),
        }}
      />

      <ResourceDetailHeader tool={tool} />

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Main Editorial & Technical Overview */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="p-6">
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              Overview &amp; Capabilities
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
              {tool.description}
            </p>

            {tool.evidenceSummary && (
              <AlertBanner tone="info" className="mt-5">
                <strong className="font-semibold">Verification Evidence:</strong>{" "}
                {tool.evidenceSummary}
              </AlertBanner>
            )}

            {tool.prerequisites.length > 0 && (
              <div className="mt-6 border-t border-edge pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Prerequisites
                </h3>
                <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-ink-muted">
                  {tool.prerequisites.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            )}

            {tool.examples.length > 0 && (
              <div className="mt-6 border-t border-edge pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Practical Use Cases &amp; Examples
                </h3>
                <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-ink-muted">
                  {tool.examples.map((ex) => (
                    <li key={ex}>{ex}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <ToolDetailInteractions
            toolId={tool.id}
            initialBookmarked={initialBookmarked}
            isAuthenticated={Boolean(session?.user?.id)}
            reviewsList={reviewsList}
            commentsList={commentsList}
          />
        </div>

        {/* Sticky Contextual Setup / Learning / Provenance Rail */}
        <div className="space-y-5 lg:col-span-4">
          <InstallationPanel tool={tool} />
          <ResourceMetadata tool={tool} versions={versions} />
        </div>
      </div>

      {/* Related Tutorials */}
      {relatedTutorials.length > 0 && (
        <section className="mt-12">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Related Written Tutorials
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {relatedTutorials.map((tut) => (
              <Link key={tut.slug} href={`/learn/${tut.slug}`} className="block h-full">
                <Card variant="interactive" className="flex h-full flex-col justify-between p-5">
                  <div>
                    <Badge tone="neutral" className="capitalize">
                      {tut.difficulty} · {tut.estimatedMinutes} min
                    </Badge>
                    <h3 className="font-editorial mt-3 text-lg font-semibold text-ink">
                      {tut.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                      {tut.summary}
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Related Video Tutorials */}
      <div id="related-videos">
        <RelatedVideosSection
          videos={relatedVideos}
          title="Related Video Walkthroughs"
          subtitle={`Indexed YouTube tutorials relevant to ${tool.name}.`}
        />
      </div>

      {/* Related Resources */}
      {relatedTools.length > 0 && (
        <section className="mt-12">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Related Ecosystem Tools
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedTools.map((rel) => (
              <ResourceCard
                key={rel.slug}
                tool={rel}
                compareHref={`/discover/compare?tools=${tool.slug},${rel.slug}`}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
