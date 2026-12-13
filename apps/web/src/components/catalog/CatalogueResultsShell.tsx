"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Filter, Search, X } from "lucide-react";
import { CatalogueSearch } from "@/components/catalog/CatalogueSearch";
import { CatalogueSidebar } from "@/components/catalog/CatalogueSidebar";
import {
  ResourceCard,
  ResourceListRow,
  type ResourceInsights,
} from "@/components/catalog/ResourceCard";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import type { CatalogTool } from "@/lib/catalog";
import type { SectionCounts } from "@/lib/marketly/directory";
import {
  buildMarketplaceHref,
  MARKETLY_ORIGIN_LABELS,
  type MarketlySort,
  type MarketlyState,
  type MarketplaceMode,
} from "@/lib/marketly/params";
import {
  getCategoryInfo,
  MARKETLY_SECTIONS,
  type MarketlySectionId,
} from "@/lib/marketly/taxonomy";

export interface CatalogueItem {
  tool: CatalogTool;
  insights: ResourceInsights;
  href: string;
}

interface CatalogueResultsShellProps {
  mode: MarketplaceMode;
  state: MarketlyState;
  items: CatalogueItem[];
  totalCount: number;
  totalPages: number;
  pageSize: number;
  taxonomyCounts: Record<MarketlySectionId, SectionCounts>;
  catalogTotal: number;
  sortAvailability: Record<MarketlySort, boolean>;
  searchPlaceholder?: string;
  children?: React.ReactNode;
}

const VIEW_STORAGE_KEY = "atlas-catalogue-view";

/**
 * Shared marketplace results area used by /discover and /marketly/{section}:
 * hierarchical sidebar, search + sort + grid/list, active filter chips,
 * resource cards with Compare links, and URL-based pagination.
 */
export function CatalogueResultsShell({
  mode,
  state,
  items,
  totalCount,
  totalPages,
  pageSize,
  taxonomyCounts,
  catalogTotal,
  sortAvailability,
  searchPlaceholder,
  children,
}: CatalogueResultsShellProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(VIEW_STORAGE_KEY);
    if (stored === "grid" || stored === "list") setViewMode(stored);
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileDrawerOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  function changeView(next: "grid" | "list") {
    setViewMode(next);
    window.localStorage.setItem(VIEW_STORAGE_KEY, next);
  }

  const href = (overrides: Partial<MarketlyState>) => buildMarketplaceHref(mode, state, { page: 1, ...overrides });
  const section = state.section ? MARKETLY_SECTIONS[state.section] : null;

  const activeChips: Array<{ label: string; removeHref: string }> = [];
  if (section && state.category) {
    const info = getCategoryInfo(section, state.category);
    activeChips.push({ label: `Category: ${info?.label ?? state.category}`, removeHref: href({ category: null }) });
  } else if (section && state.group) {
    const g = section.groups.find((x) => x.slug === state.group);
    activeChips.push({ label: `Group: ${g?.label ?? state.group}`, removeHref: href({ group: null }) });
  }
  if (state.q) activeChips.push({ label: `Query: "${state.q}"`, removeHref: href({ q: "" }) });
  if (state.origin !== "all") {
    activeChips.push({ label: `Publisher: ${MARKETLY_ORIGIN_LABELS[state.origin]}`, removeHref: href({ origin: "all" }) });
  }
  if (state.surface !== "all") {
    activeChips.push({ label: `Surface: ${state.surface.replaceAll("_", " ")}`, removeHref: href({ surface: "all" }) });
  }
  if (state.difficulty !== "all") {
    activeChips.push({ label: `Difficulty: ${state.difficulty}`, removeHref: href({ difficulty: "all" }) });
  }
  const resetHref = buildMarketplaceHref(mode, { section: state.section });

  const startIdx = totalCount === 0 ? 0 : (state.page - 1) * pageSize + 1;
  const endIdx = Math.min(state.page * pageSize, totalCount);

  return (
    <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-start">
      <CatalogueSidebar
        mode={mode}
        state={state}
        taxonomyCounts={taxonomyCounts}
        catalogTotal={catalogTotal}
        mobileOpen={mobileDrawerOpen}
        onMobileClose={() => setMobileDrawerOpen(false)}
      />

      <div className="min-w-0 flex-1 space-y-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <Button type="button" variant="secondary" size="sm" onClick={() => setMobileDrawerOpen(true)}>
              <Filter className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
              Categories &amp; Filters
              {activeChips.length > 0 && (
                <span className="ml-1 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-on-accent">
                  {activeChips.length}
                </span>
              )}
            </Button>
            <span className="text-xs text-ink-muted">{totalCount} matching</span>
          </div>

          <CatalogueSearch
            mode={mode}
            state={state}
            sortAvailability={sortAvailability}
            placeholder={searchPlaceholder}
            viewMode={viewMode}
            onViewModeChange={changeView}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-edge pb-3 text-xs">
          <div className="flex flex-wrap items-center gap-2" aria-live="polite">
            <span className="font-medium text-ink-muted">
              {totalCount === 0
                ? "0 matching resources"
                : `Showing ${startIdx}–${endIdx} of ${totalCount.toLocaleString()} resources`}
            </span>
            {activeChips.map((chip) => (
              <Link
                key={chip.label}
                href={chip.removeHref}
                className="inline-flex items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-accent-text transition-colors hover:bg-accent/20"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3" aria-hidden="true" />
              </Link>
            ))}
            {activeChips.length > 0 && (
              <Link href={resetHref} className="text-[11px] font-medium text-ink-muted underline-offset-2 hover:text-ink hover:underline">
                Reset all
              </Link>
            )}
          </div>
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" aria-hidden="true" />}
            title="No matching resources found"
            description={
              state.category
                ? "No resources in this category match the current search and filters."
                : "Adjust your search query or clear one of the active filters in the sidebar."
            }
            action={
              <Link
                href={resetHref}
                className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-hover"
              >
                Reset all filters
              </Link>
            }
          />
        ) : viewMode === "grid" ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map(({ tool, insights, href: detailHref }) => (
              <ResourceCard
                key={tool.slug}
                tool={tool}
                href={detailHref}
                insights={insights}
                compareHref={`/discover/compare?tools=${encodeURIComponent(tool.slug)}`}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {items.map(({ tool, insights, href: detailHref }) => (
              <ResourceListRow
                key={tool.slug}
                tool={tool}
                href={detailHref}
                insights={insights}
                compareHref={`/discover/compare?tools=${encodeURIComponent(tool.slug)}`}
              />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav aria-label="Pagination" className="flex items-center justify-between border-t border-edge pt-5 text-xs">
            <span className="text-ink-muted">
              Page <strong className="text-ink">{state.page}</strong> of <strong className="text-ink">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              {state.page > 1 && (
                <Link
                  href={buildMarketplaceHref(mode, state, { page: state.page - 1 })}
                  className="inline-flex h-9 items-center rounded-lg border border-edge bg-surface px-3.5 font-medium text-ink transition-colors hover:border-edge-strong hover:bg-surface-hover"
                >
                  &larr; Previous
                </Link>
              )}
              {state.page < totalPages && (
                <Link
                  href={buildMarketplaceHref(mode, state, { page: state.page + 1 })}
                  className="inline-flex h-9 items-center rounded-lg bg-accent px-3.5 font-medium text-on-accent transition-colors hover:bg-accent-hover"
                >
                  Next &rarr;
                </Link>
              )}
            </div>
          </nav>
        )}

        <p className="border-t border-edge pt-4 text-[11px] leading-relaxed text-ink-subtle">
          Listings are imported from public registries with attribution and link to their original source. Claude Atlas
          does not install, run or security-review listed software. The Atlas Score is computed from listed metadata, not
          an external rating; there are no sponsored placements.{" "}
          <Link href="/methodology#ranking" className="text-accent-text hover:underline">
            How ranking works
          </Link>
        </p>
      </div>

      {children}
    </div>
  );
}
