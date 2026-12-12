"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Filter, Search, X } from "lucide-react";
import { CatalogueSearch } from "@/components/catalog/CatalogueSearch";
import { CatalogueSidebar } from "@/components/catalog/CatalogueSidebar";
import {
  buildDiscoverHref,
  type DiscoverFilterParams,
} from "@/components/catalog/discover-params";
import { ResourceCard, ResourceListRow } from "@/components/catalog/ResourceCard";
import { TOOL_TYPE_META } from "@/components/catalog/tool-type-meta";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/primitives";
import type { CatalogTool } from "@/lib/catalog";

interface CatalogueResultsShellProps {
  tools: CatalogTool[];
  totalCount: number;
  page: number;
  totalPages: number;
  pageSize: number;
  currentFilters: DiscoverFilterParams;
  totalCatalogCount: number;
  countsByType: Record<string, number>;
  officialCount: number;
  communityCount: number;
  children?: React.ReactNode;
}

export function CatalogueResultsShell({
  tools,
  totalCount,
  page,
  totalPages,
  pageSize,
  currentFilters,
  totalCatalogCount,
  countsByType,
  officialCount,
  communityCount,
  children,
}: CatalogueResultsShellProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileDrawerOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const q = currentFilters.q ?? "";
  const type = currentFilters.type ?? "all";
  const origin = currentFilters.origin ?? "all";
  const difficulty = currentFilters.difficulty ?? "all";
  const surface = currentFilters.surface ?? "all";
  const sort = currentFilters.sort ?? "popular";

  const activeChips: Array<{ label: string; removeHref: string }> = [];
  if (q) activeChips.push({ label: `Query: "${q}"`, removeHref: buildDiscoverHref(currentFilters, { q: "", page: 1 }) });
  if (type !== "all") {
    const label = TOOL_TYPE_META[type as CatalogTool["toolType"]]?.pluralLabel ?? type;
    activeChips.push({ label: `Type: ${label}`, removeHref: buildDiscoverHref(currentFilters, { type: "all", page: 1 }) });
  }
  if (origin !== "all") {
    activeChips.push({
      label: `Origin: ${origin === "official" ? "Official" : "Community"}`,
      removeHref: buildDiscoverHref(currentFilters, { origin: "all", page: 1 }),
    });
  }
  if (surface !== "all") {
    activeChips.push({
      label: `Surface: ${surface.replaceAll("_", " ")}`,
      removeHref: buildDiscoverHref(currentFilters, { surface: "all", page: 1 }),
    });
  }
  if (difficulty !== "all") {
    activeChips.push({
      label: `Difficulty: ${difficulty}`,
      removeHref: buildDiscoverHref(currentFilters, { difficulty: "all", page: 1 }),
    });
  }

  const startIdx = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(page * pageSize, totalCount);

  return (
    <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-start">
      <CatalogueSidebar
        currentFilters={currentFilters}
        totalCatalogCount={totalCatalogCount}
        countsByType={countsByType}
        officialCount={officialCount}
        communityCount={communityCount}
        mobileOpen={mobileDrawerOpen}
        onMobileClose={() => setMobileDrawerOpen(false)}
      />

      <div className="min-w-0 flex-1 space-y-5">
        {/* Search Bar + Mobile Filter Drawer Trigger */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setMobileDrawerOpen(true)}
            >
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
            initialQuery={q}
            initialSort={sort}
            currentType={type}
            currentOrigin={origin}
            currentDifficulty={difficulty}
            currentSurface={surface}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
          />
        </div>

        {/* Active Filter Bar & Real Result Counter */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-edge pb-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-ink-muted">
              {totalCount === 0
                ? "0 matching resources"
                : `Showing ${startIdx}–${endIdx} of ${totalCount} verified resources`}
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
              <Link
                href="/discover"
                className="text-[11px] font-medium text-ink-muted underline-offset-2 hover:text-ink hover:underline"
              >
                Reset all
              </Link>
            )}
          </div>
        </div>

        {/* Results Area: Grid or List or Honest Empty State */}
        {tools.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" aria-hidden="true" />}
            title="No matching resources found"
            description="Adjust your search query or clear one of the active filters in the sidebar."
            action={
              <Link
                href="/discover"
                className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-hover"
              >
                Reset all filters
              </Link>
            }
          />
        ) : viewMode === "grid" ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {tools.map((tool) => (
              <ResourceCard
                key={tool.slug}
                tool={tool}
                compareHref={`/discover/compare?tools=${tool.slug}`}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {tools.map((tool) => (
              <ResourceListRow
                key={tool.slug}
                tool={tool}
                compareHref={`/discover/compare?tools=${tool.slug}`}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-edge pt-5 text-xs">
            <span className="text-ink-muted">
              Page <strong className="text-ink">{page}</strong> of{" "}
              <strong className="text-ink">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              {page > 1 && (
                <Link
                  href={buildDiscoverHref(currentFilters, { page: page - 1 })}
                  className="inline-flex h-9 items-center rounded-lg border border-edge bg-surface px-3.5 font-medium text-ink transition-colors hover:border-edge-strong hover:bg-surface-hover"
                >
                  &larr; Previous
                </Link>
              )}
              {page < totalPages && (
                <Link
                  href={buildDiscoverHref(currentFilters, { page: page + 1 })}
                  className="inline-flex h-9 items-center rounded-lg bg-accent px-3.5 font-medium text-on-accent transition-colors hover:bg-accent-hover"
                >
                  Next &rarr;
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {children}
    </div>
  );
}
