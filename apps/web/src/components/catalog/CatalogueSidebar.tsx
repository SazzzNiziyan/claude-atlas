"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Boxes,
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
  Layers,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  buildDiscoverHref,
  type DiscoverFilterParams,
} from "@/components/catalog/discover-params";
import { ORDERED_TOOL_TYPES } from "@/components/catalog/tool-type-meta";
import { cn } from "@/lib/utils";

export interface CatalogueSidebarProps {
  currentFilters: DiscoverFilterParams;
  totalCatalogCount: number;
  countsByType: Record<string, number>;
  officialCount: number;
  communityCount: number;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

const DIFFICULTY_OPTIONS = [
  { value: "all", label: "All levels" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const SURFACE_OPTIONS = [
  { value: "all", label: "All surfaces" },
  { value: "claude_code", label: "Claude Code" },
  { value: "claude_desktop", label: "Claude Desktop" },
  { value: "claude_web", label: "Claude Web" },
  { value: "api", label: "Messages API" },
  { value: "mcp_client", label: "MCP Client" },
  { value: "n8n", label: "n8n" },
];

export function CatalogueSidebar({
  currentFilters,
  totalCatalogCount,
  countsByType,
  officialCount,
  communityCount,
  mobileOpen = false,
  onMobileClose,
}: CatalogueSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  const activeType = currentFilters.type ?? "all";
  const activeOrigin = currentFilters.origin ?? "all";
  const activeDifficulty = currentFilters.difficulty ?? "all";
  const activeSurface = currentFilters.surface ?? "all";

  const sidebarBody = (isDrawer: boolean) => (
    <div className="space-y-6">
      {/* Header / Collapse Toggle */}
      <div className="flex items-center justify-between px-1">
        {(!collapsed || isDrawer) && (
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            Categories
          </span>
        )}
        {!isDrawer && (
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand category sidebar" : "Collapse category sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-edge bg-surface text-ink-muted transition-colors hover:border-edge-strong hover:bg-surface-hover hover:text-ink cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Category List */}
      <nav aria-label="Resource categories" className="space-y-0.5">
        <Link
          href={buildDiscoverHref(currentFilters, { type: "all", page: 1 })}
          onClick={isDrawer ? onMobileClose : undefined}
          title={collapsed && !isDrawer ? `All Resources (${totalCatalogCount})` : undefined}
          className={cn(
            "flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
            activeType === "all"
              ? "bg-surface-secondary text-ink border border-edge-strong"
              : "border border-transparent text-ink-muted hover:bg-surface-hover hover:text-ink",
          )}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Layers
              className={cn(
                "h-4 w-4 shrink-0",
                activeType === "all" ? "text-accent-text" : "text-ink-subtle",
              )}
              aria-hidden="true"
            />
            {(!collapsed || isDrawer) && <span className="truncate">All Resources</span>}
          </span>
          {(!collapsed || isDrawer) && (
            <span className="ml-2 shrink-0 rounded-md bg-surface px-1.5 py-0.5 font-mono-code text-[10px] text-ink-subtle">
              {totalCatalogCount}
            </span>
          )}
        </Link>

        {ORDERED_TOOL_TYPES.map(({ value, pluralLabel, Icon }) => {
          const count = countsByType[value] ?? 0;
          const active = activeType === value;
          return (
            <Link
              key={value}
              href={buildDiscoverHref(currentFilters, { type: value, page: 1 })}
              onClick={isDrawer ? onMobileClose : undefined}
              title={collapsed && !isDrawer ? `${pluralLabel} (${count})` : undefined}
              className={cn(
                "flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                active
                  ? "bg-surface-secondary text-ink border border-edge-strong"
                  : "border border-transparent text-ink-muted hover:bg-surface-hover hover:text-ink",
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-accent-text" : "text-ink-subtle",
                  )}
                  aria-hidden="true"
                />
                {(!collapsed || isDrawer) && <span className="truncate">{pluralLabel}</span>}
              </span>
              {(!collapsed || isDrawer) && (
                <span className="ml-2 shrink-0 font-mono-code text-[11px] text-ink-subtle">
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Secondary Contextual Filters & Ecosystem Links */}
      {(!collapsed || isDrawer) && (
        <>
          {/* Source Origin */}
          <div className="border-t border-edge pt-4">
            <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Source Origin
            </p>
            <div className="mt-2 space-y-0.5">
              {[
                { value: "all", label: "All Sources", count: totalCatalogCount },
                { value: "official", label: "Official Anthropic", count: officialCount },
                { value: "community", label: "Community & OSS", count: communityCount },
              ].map((opt) => {
                const active = activeOrigin === opt.value;
                return (
                  <Link
                    key={opt.value}
                    href={buildDiscoverHref(currentFilters, { origin: opt.value, page: 1 })}
                    onClick={isDrawer ? onMobileClose : undefined}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors",
                      active
                        ? "bg-surface-secondary font-medium text-ink"
                        : "text-ink-muted hover:bg-surface-hover hover:text-ink",
                    )}
                  >
                    <span>{opt.label}</span>
                    <span className="font-mono-code text-[10px] text-ink-subtle">{opt.count}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Compatibility Surface */}
          <div className="border-t border-edge pt-4">
            <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Compatibility
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 px-1">
              {SURFACE_OPTIONS.map((opt) => {
                const active = activeSurface === opt.value;
                return (
                  <Link
                    key={opt.value}
                    href={buildDiscoverHref(currentFilters, { surface: opt.value, page: 1 })}
                    onClick={isDrawer ? onMobileClose : undefined}
                    className={cn(
                      "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                      active
                        ? "border-accent-border bg-accent-soft text-accent-text"
                        : "border-edge bg-surface text-ink-muted hover:border-edge-strong hover:text-ink",
                    )}
                  >
                    {opt.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Difficulty */}
          <div className="border-t border-edge pt-4">
            <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Difficulty
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5 px-1">
              {DIFFICULTY_OPTIONS.map((opt) => {
                const active = activeDifficulty === opt.value;
                return (
                  <Link
                    key={opt.value}
                    href={buildDiscoverHref(currentFilters, { difficulty: opt.value, page: 1 })}
                    onClick={isDrawer ? onMobileClose : undefined}
                    className={cn(
                      "rounded-md border px-2 py-1 text-center text-[11px] font-medium transition-colors",
                      active
                        ? "border-accent-border bg-accent-soft text-accent-text"
                        : "border-edge bg-surface text-ink-muted hover:border-edge-strong hover:text-ink",
                    )}
                  >
                    {opt.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Quick Directory Tools */}
          <div className="space-y-1 border-t border-edge pt-4">
            <Link
              href="/products"
              onClick={isDrawer ? onMobileClose : undefined}
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
            >
              <Boxes className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
              Claude Products Guide
            </Link>
            <Link
              href="/discover/compare"
              onClick={isDrawer ? onMobileClose : undefined}
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
            >
              <GitCompareArrows className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
              Compare Tools
            </Link>
          </div>
        </>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Compact Sidebar */}
      <aside
        aria-label="Catalogue category sidebar"
        className={cn(
          "hidden shrink-0 transition-[width] duration-200 lg:block",
          collapsed ? "w-14" : "w-60",
        )}
      >
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-xl border border-edge bg-surface p-3 pr-2.5">
          {sidebarBody(false)}
        </div>
      </aside>

      {/* Mobile Filter Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Category and filter drawer"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          <div
            className="fixed inset-0 bg-canvas/80 backdrop-blur-xs"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-edge bg-surface p-5 shadow-2xl overflow-y-auto">
            <div className="mb-4 flex items-center justify-between border-b border-edge pb-3">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                <SlidersHorizontal className="h-4 w-4 text-accent-text" aria-hidden="true" />
                Categories &amp; Filters
              </span>
              <button
                type="button"
                onClick={onMobileClose}
                aria-label="Close filter drawer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-edge text-ink-muted hover:bg-surface-hover hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {sidebarBody(true)}
          </div>
        </div>
      )}
    </>
  );
}
