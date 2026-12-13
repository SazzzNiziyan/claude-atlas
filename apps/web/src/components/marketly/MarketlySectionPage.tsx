import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { OpenAssistantButton } from "@/components/assistant/OpenAssistantButton";
import { MarketlyCategorySidebar } from "@/components/marketly/MarketlyCategorySidebar";
import { MarketlyDirectoryClient } from "@/components/marketly/MarketlyDirectoryClient";
import type { MarketlyListingData } from "@/components/marketly/MarketlyListingCard";
import { MarketlySectionTabs } from "@/components/marketly/MarketlySectionTabs";
import { AlertBanner, Breadcrumbs, EmptyState } from "@/components/ui/primitives";
import { queryDirectory } from "@/lib/marketly/directory";
import {
  buildMarketlyHref,
  headingFor,
  parseMarketlySearchParams,
  resolveMarketlyPath,
  type MarketlyState,
} from "@/lib/marketly/params";
import { getCategoryInfo, MARKETLY_SECTIONS, type MarketlySectionId } from "@/lib/marketly/taxonomy";
import { buildMetadata } from "@/lib/seo";

export interface MarketlySectionRouteProps {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function buildSectionMetadata(
  sectionId: MarketlySectionId,
  { params }: Pick<MarketlySectionRouteProps, "params">,
): Promise<Metadata> {
  const { path = [] } = await params;
  const resolved = resolveMarketlyPath(sectionId, path);
  if (!resolved) {
    return buildMetadata({
      title: "Category Not Found — Marketly | Claude Atlas",
      description: "The requested Marketly category does not exist.",
      path: `/marketly/${sectionId}`,
      noIndex: true,
    });
  }
  const { title, description } = headingFor(resolved);
  return buildMetadata({
    title: `${title} — Marketly | Claude Atlas`,
    description,
    path: buildMarketlyHref({
      section: sectionId,
      group: resolved.group?.slug ?? null,
      category: resolved.category?.slug ?? null,
    }),
  });
}

export async function MarketlySectionPage({
  sectionId,
  params,
  searchParams,
}: MarketlySectionRouteProps & { sectionId: MarketlySectionId }) {
  const [{ path = [] }, sp] = await Promise.all([params, searchParams]);
  const resolved = resolveMarketlyPath(sectionId, path);
  if (!resolved) notFound();

  const parsed = parseMarketlySearchParams(sp);
  const state: MarketlyState = {
    section: sectionId,
    group: resolved.group?.slug ?? null,
    category: resolved.category?.slug ?? null,
    ...parsed,
  };

  const result = await queryDirectory(state);
  const section = MARKETLY_SECTIONS[sectionId];
  const { title, description } = headingFor(resolved);

  const items: MarketlyListingData[] = result.entries.map((e) => ({
    tool: e.tool,
    metrics: e.metrics,
    score: e.score,
    categoryLabels: e.categories
      .map((c) => getCategoryInfo(section, c.slug)?.label)
      .filter((l): l is string => Boolean(l)),
  }));

  const crumbs: Array<{ label: string; href?: string }> = [
    { label: "Marketly", href: "/marketly" },
    { label: section.label, href: `/marketly/${sectionId}` },
  ];
  if (resolved.group) {
    crumbs.push({ label: resolved.group.label, href: buildMarketlyHref({ section: sectionId, group: resolved.group.slug }) });
  }
  if (resolved.category) crumbs.push({ label: resolved.category.label });

  const pageState = { ...state, page: result.page };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <MarketlySectionTabs active={sectionId} className="mb-6" />
      <Breadcrumbs items={crumbs} />

      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          <h1 className="font-editorial text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/discover/compare"
            className="inline-flex h-10 items-center rounded-lg border border-edge-strong bg-elevated px-4 text-xs font-medium text-ink transition-colors hover:bg-muted"
          >
            Compare Tools
          </Link>
          <OpenAssistantButton
            label="Ask AI Assistant"
            prefillQuery={`Which ${section.noun.toLowerCase()} would help with my project?`}
            className="text-xs"
          />
        </div>
      </header>

      {!result.dbConnected && (
        <AlertBanner tone="warning" className="mt-5">
          The database is unavailable, so this page is showing the bundled verified catalogue snapshot.
          Ratings, bookmarks and member submissions are not included.
        </AlertBanner>
      )}
      {result.truncated && (
        <AlertBanner tone="warning" className="mt-5">
          This section exceeded the in-memory listing limit; some resources are not shown.
        </AlertBanner>
      )}

      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
        <MarketlyCategorySidebar
          state={pageState}
          sectionTotal={result.sectionTotal}
          categoryCounts={result.categoryCounts}
          groupCounts={result.groupCounts}
        />

        <div className="min-w-0 flex-1 space-y-5">
          <MarketlyDirectoryClient
            state={pageState}
            items={items}
            sortAvailability={result.sortAvailability}
            sectionNoun={section.noun}
          />

          <p className="text-xs text-ink-muted" aria-live="polite">
            {result.totalCount === 0
              ? "No matching resources."
              : `Showing ${(result.page - 1) * 24 + 1}–${(result.page - 1) * 24 + items.length} of ${result.totalCount.toLocaleString()}`}
          </p>

          {result.totalCount === 0 && (
            <EmptyState
              icon={<SearchX className="h-5 w-5" aria-hidden="true" />}
              title="No resources found"
              description={
                state.q
                  ? `Nothing in ${title} matches “${state.q}”. Try a broader search or another category.`
                  : "No resources are classified into this category yet."
              }
              action={
                <Link href={`/marketly/${sectionId}`} className="text-sm font-semibold text-accent-text hover:underline">
                  View all {section.noun.toLowerCase()}
                </Link>
              }
            />
          )}

          {result.totalPages > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-between border-t border-edge pt-4 text-xs">
              {result.page > 1 ? (
                <Link
                  href={buildMarketlyHref(pageState, { page: result.page - 1 })}
                  className="inline-flex min-h-11 items-center gap-1 font-medium text-accent-text hover:underline"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
                </Link>
              ) : (
                <span />
              )}
              <span className="text-ink-muted">
                Page {result.page} of {result.totalPages}
              </span>
              {result.page < result.totalPages ? (
                <Link
                  href={buildMarketlyHref(pageState, { page: result.page + 1 })}
                  className="inline-flex min-h-11 items-center gap-1 font-medium text-accent-text hover:underline"
                >
                  Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}

          <p className="border-t border-edge pt-4 text-[11px] leading-relaxed text-ink-subtle">
            Listings are imported from public registries with attribution and link to their original source.
            Claude Atlas does not install, run or security-review listed software. The Atlas Score is computed from
            listed metadata, not an external rating; there are no sponsored placements.{" "}
            <Link href="/methodology" className="text-accent-text hover:underline">
              How ranking works
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
