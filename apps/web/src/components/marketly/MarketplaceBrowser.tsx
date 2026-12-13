import type { Metadata } from "next";
import Link from "next/link";
import { OpenAssistantButton } from "@/components/assistant/OpenAssistantButton";
import { CatalogueRightRail } from "@/components/catalog/CatalogueLayout";
import {
  CatalogueResultsShell,
  type CatalogueItem,
} from "@/components/catalog/CatalogueResultsShell";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { MarketlySectionTabs } from "@/components/marketly/MarketlySectionTabs";
import { AlertBanner } from "@/components/ui/primitives";
import { DISPLAY_CATEGORIES } from "@/lib/marketly/classify";
import { MARKETLY_PAGE_SIZE, queryDirectory, type DirectoryResult } from "@/lib/marketly/directory";
import {
  buildMarketlyHref,
  buildMarketplaceHref,
  headingFor,
  marketlyResourceHref,
  resolveState,
  type MarketlyState,
  type MarketplaceMode,
} from "@/lib/marketly/params";
import { getCategoryInfo, MARKETLY_SECTIONS, MARKETLY_SECTION_ORDER } from "@/lib/marketly/taxonomy";
import { buildMetadata } from "@/lib/seo";

/**
 * SEO metadata for both entry points. The canonical URL of any section/category
 * view is its path-based /marketly URL, so /discover?section=... never competes
 * with it in search results.
 */
export function buildMarketplaceMetadata(state: MarketlyState | null): Metadata {
  if (!state) {
    return buildMetadata({
      title: "Category Not Found — Marketly | Claude Atlas",
      description: "The requested Marketly category does not exist.",
      path: "/discover",
      noIndex: true,
    });
  }
  const resolved = resolveState(state);
  const { title, description } = headingFor(resolved);
  return buildMetadata({
    title: `${title} — Marketly | Claude Atlas`,
    description,
    path: state.section
      ? buildMarketlyHref({ section: state.section, group: state.group, category: state.category })
      : "/discover",
  });
}

export async function MarketplaceBrowser({
  mode,
  state,
  footer,
}: {
  mode: MarketplaceMode;
  state: MarketlyState;
  footer?: React.ReactNode;
}) {
  const result: DirectoryResult = await queryDirectory(state);
  const pageState: MarketlyState = { ...state, page: result.page };
  const resolved = resolveState(pageState);
  const { title, description } = headingFor(resolved);
  const section = state.section ? MARKETLY_SECTIONS[state.section] : null;

  const items: CatalogueItem[] = result.entries.map((e) => {
    const entrySection = MARKETLY_SECTIONS[e.section];
    return {
      tool: e.tool,
      href: mode === "marketly" ? marketlyResourceHref(e.tool.slug) : `/discover/${encodeURIComponent(e.tool.slug)}`,
      insights: {
        score: e.score,
        metrics: e.metrics,
        categoryLabels: e.categories
          .slice(0, DISPLAY_CATEGORIES)
          .map((c) => getCategoryInfo(entrySection, c.slug)?.label)
          .filter((l): l is string => Boolean(l)),
      },
    };
  });

  const breadcrumbs: Array<{ label: string; href?: string }> = [
    { label: "Home", href: "/" },
    { label: "Marketly", href: "/marketly" },
  ];
  if (mode === "discover") breadcrumbs.push({ label: "Browse All", href: "/discover" });
  if (resolved) {
    breadcrumbs.push({ label: resolved.section.label, href: buildMarketplaceHref(mode, { section: resolved.section.id }) });
    if (resolved.group) {
      breadcrumbs.push({
        label: resolved.group.label,
        href: buildMarketplaceHref(mode, { section: resolved.section.id, group: resolved.group.slug }),
      });
    }
    if (resolved.category) breadcrumbs.push({ label: resolved.category.label });
  }
  // The last crumb is the current page.
  const last = breadcrumbs[breadcrumbs.length - 1];
  breadcrumbs[breadcrumbs.length - 1] = { label: last.label };

  const sectionCounts = Object.fromEntries(
    MARKETLY_SECTION_ORDER.map((id) => [id, result.taxonomyCounts[id].total]),
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={breadcrumbs}
        backLink={
          resolved
            ? { label: mode === "discover" ? "Back to Browse All" : "Back to Marketly", href: mode === "discover" ? "/discover" : "/marketly" }
            : { label: "Back to Marketly", href: "/marketly" }
        }
        badge={`${result.catalogTotal.toLocaleString()} Ecosystem Resources`}
        title={title}
        description={description}
        actions={
          <>
            <Link
              href="/products"
              className="inline-flex h-10 items-center rounded-lg border border-edge-strong bg-elevated px-4 text-xs font-medium text-ink transition-colors hover:bg-muted"
            >
              Collections
            </Link>
            <Link
              href="/discover/compare"
              className="inline-flex h-10 items-center rounded-lg border border-edge-strong bg-elevated px-4 text-xs font-medium text-ink transition-colors hover:bg-muted"
            >
              Compare Tools
            </Link>
            <OpenAssistantButton
              label="Ask AI Assistant"
              prefillQuery={
                section
                  ? `Which ${section.noun.toLowerCase()} would help with my project?`
                  : "Which MCP server or skill is best for my project?"
              }
              className="text-xs"
            />
          </>
        }
        sectionNav="marketly"
        sectionNavActiveHref={mode === "discover" ? "/discover" : undefined}
      />

      <MarketlySectionTabs active={state.section} counts={sectionCounts} mode={mode} className="mt-6" />

      {!result.dbConnected && (
        <AlertBanner tone="warning" className="mt-5">
          The database is unavailable, so this page shows the bundled verified catalogue snapshot (
          {result.catalogTotal.toLocaleString()} records). Ratings, bookmarks and member submissions are not included.
        </AlertBanner>
      )}
      {result.truncated && (
        <AlertBanner tone="warning" className="mt-5">
          A section exceeded the in-memory listing limit; some resources are not shown.
        </AlertBanner>
      )}

      <CatalogueResultsShell
        mode={mode}
        state={pageState}
        items={items}
        totalCount={result.totalCount}
        totalPages={result.totalPages}
        pageSize={MARKETLY_PAGE_SIZE}
        taxonomyCounts={result.taxonomyCounts}
        catalogTotal={result.catalogTotal}
        sortAvailability={result.sortAvailability}
        searchPlaceholder={section ? `Search ${section.noun.toLowerCase()}...` : undefined}
      >
        <CatalogueRightRail officialCount={result.officialCount} communityCount={result.communityCount} />
      </CatalogueResultsShell>

      {footer}
    </div>
  );
}
