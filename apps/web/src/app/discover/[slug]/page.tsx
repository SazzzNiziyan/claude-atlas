import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/auth";
import {
  ArchitectureSection,
  CapabilityList,
  CompatibilityMatrix,
  ConfigurationExamples,
  LimitationsSection,
  ResourceOverview,
  SecuritySection,
} from "@/components/catalog/detail-sections";
import { InstallationPanel } from "@/components/catalog/InstallationPanel";
import { ResourceCard } from "@/components/catalog/ResourceCard";
import { ResourceDetailHeader } from "@/components/catalog/ResourceDetailHeader";
import { ResourceMetadata } from "@/components/catalog/ResourceMetadata";
import { ToolDetailInteractions } from "@/components/catalog/ToolDetailInteractions";
import { MarketlyResourceInsights } from "@/components/marketly/MarketlyResourceInsights";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { getToolDetailBySlug, listTutorialsMetadata } from "@/lib/catalog";
import {
  buildCompatibilityMatrix,
  buildStructuredDocumentation,
} from "@/lib/resource-documentation";
import {
  buildBreadcrumbJsonLd,
  buildMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { getRelatedVideosForTopic } from "@/lib/videos";
import { classifyTool } from "@/lib/marketly/classify";
import { buildMarketlyHref } from "@/lib/marketly/params";
import { findGroupForCategory, getCategoryInfo, MARKETLY_SECTIONS } from "@/lib/marketly/taxonomy";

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

  const structuredDoc = buildStructuredDocumentation(tool);
  const compatibilityRows = buildCompatibilityMatrix(tool);
  const isEducational = tool.toolType === "course" || tool.toolType === "documentation";


  // Marketly breadcrumb: Marketly / Section / Group / Category / Resource (primary category).
  const { section: sectionId, matches } = classifyTool(tool);
  const marketlySection = MARKETLY_SECTIONS[sectionId];
  const primary = matches[0];
  const primaryGroup = primary ? findGroupForCategory(marketlySection, primary.slug) : null;
  const primaryInfo = primary ? getCategoryInfo(marketlySection, primary.slug) : null;
  const breadcrumbItems: Array<{ label: string; href?: string }> = [
    { label: "Home", href: "/" },
    { label: "Marketly", href: "/marketly" },
    { label: marketlySection.label, href: `/marketly/${sectionId}` },
  ];
  if (primaryGroup && primaryInfo) {
    breadcrumbItems.push(
      { label: primaryGroup.label, href: buildMarketlyHref({ section: sectionId, group: primaryGroup.slug }) },
      {
        label: primaryInfo.label,
        href: buildMarketlyHref({ section: sectionId, group: primaryGroup.slug, category: primaryInfo.slug }),
      },
    );
  }
  breadcrumbItems.push({ label: tool.name });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 [&>nav]:mb-0">
        <Breadcrumbs items={breadcrumbItems} />
        <Link
          href={`/marketly/${sectionId}`}
          aria-label={`Back to ${marketlySection.label}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-edge-strong hover:bg-surface-hover hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
          Back to {marketlySection.label}
        </Link>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Marketly", path: "/marketly" },
              { name: marketlySection.label, path: `/marketly/${sectionId}` },
              { name: tool.name },
            ]),
          ),
        }}
      />

      <ResourceDetailHeader tool={tool} />

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Main Editorial & Technical Documentation (Adapted by Resource Type) */}
        <div className="space-y-6 lg:col-span-8">
          <ResourceOverview
            doc={structuredDoc}
            description={tool.description}
            evidenceSummary={tool.evidenceSummary}
          />

          <MarketlyResourceInsights tool={tool} />

          <CapabilityList capabilities={structuredDoc.capabilities} />

          {!isEducational && (
            <ArchitectureSection
              architecture={structuredDoc.architecture}
              technicalDetails={structuredDoc.technicalDetails}
            />
          )}

          {!isEducational && <CompatibilityMatrix rows={compatibilityRows} />}

          <ConfigurationExamples
            installCommand={tool.installCommand}
            configSnippet={tool.configSnippet}
            useCases={structuredDoc.useCases}
            toolType={tool.toolType}
          />

          {!isEducational && <SecuritySection security={structuredDoc.permissionsAndSecurity} />}

          <LimitationsSection
            limitations={structuredDoc.limitations}
            troubleshooting={structuredDoc.troubleshooting}
            references={structuredDoc.documentationReferences}
          />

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
