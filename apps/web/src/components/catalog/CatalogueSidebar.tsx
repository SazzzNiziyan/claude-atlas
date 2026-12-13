"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Boxes,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
  Layers,
  Plug,
  SlidersHorizontal,
  Terminal,
  X,
} from "lucide-react";
import type { SectionCounts } from "@/lib/marketly/directory";
import {
  buildMarketplaceHref,
  DIFFICULTIES,
  MARKETLY_ORIGIN_LABELS,
  MARKETLY_ORIGINS,
  SURFACES,
  type MarketlyState,
  type MarketplaceMode,
} from "@/lib/marketly/params";
import {
  getCategoryInfo,
  MARKETLY_SECTION_ORDER,
  MARKETLY_SECTIONS,
  type MarketlySectionId,
} from "@/lib/marketly/taxonomy";
import { cn } from "@/lib/utils";

const SECTION_ICONS: Record<MarketlySectionId, typeof Terminal> = {
  skills: Terminal,
  mcp: Plug,
  plugins: Layers,
  others: Boxes,
};

const SURFACE_LABELS: Record<(typeof SURFACES)[number], string> = {
  all: "All surfaces",
  claude_code: "Claude Code",
  claude_desktop: "Claude Desktop",
  claude_web: "Claude Web",
  api: "Messages API",
  mcp_client: "MCP Client",
  n8n: "n8n",
};

const DIFFICULTY_LABELS: Record<(typeof DIFFICULTIES)[number], string> = {
  all: "All levels",
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export interface CatalogueSidebarProps {
  mode: MarketplaceMode;
  state: MarketlyState;
  taxonomyCounts: Record<MarketlySectionId, SectionCounts>;
  catalogTotal: number;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

/**
 * Shared marketplace sidebar for /discover and /marketly/{section}: section ->
 * category group -> category hierarchy (Claude Marketplaces-style), followed by
 * the publisher, compatibility and difficulty filters. Every link is a URL, so
 * state survives refresh, back/forward and sharing.
 */
export function CatalogueSidebar({
  mode,
  state,
  taxonomyCounts,
  catalogTotal,
  mobileOpen = false,
  onMobileClose,
}: CatalogueSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  // Taxonomy changes keep search/sort/filters but reset pagination.
  const href = (overrides: Partial<MarketlyState>) => buildMarketplaceHref(mode, state, { page: 1, ...overrides });

  const sidebarBody = (isDrawer: boolean) => {
    const showLabels = !collapsed || isDrawer;
    const close = isDrawer ? onMobileClose : undefined;
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between px-1">
          {showLabels && (
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">Categories</span>
          )}
          {!isDrawer && (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Expand category sidebar" : "Collapse category sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-edge bg-surface text-ink-muted transition-colors hover:border-edge-strong hover:bg-surface-hover hover:text-ink cursor-pointer"
            >
              {collapsed ? <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          )}
        </div>

        <nav aria-label="Marketplace categories" className="space-y-1 text-xs">
          <Link
            href={buildMarketplaceHref("discover", state, { section: null, group: null, category: null, page: 1 })}
            onClick={close}
            aria-current={mode === "discover" && !state.section ? "page" : undefined}
            title={!showLabels ? `All Resources (${catalogTotal})` : undefined}
            className={cn(
              "flex items-center justify-between rounded-lg border px-2.5 py-2 font-medium transition-colors",
              !state.section
                ? "border-edge-strong bg-surface-secondary text-ink"
                : "border-transparent text-ink-muted hover:bg-surface-hover hover:text-ink",
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Layers className={cn("h-4 w-4 shrink-0", !state.section ? "text-accent-text" : "text-ink-subtle")} aria-hidden="true" />
              {showLabels && <span className="truncate">All Resources</span>}
            </span>
            {showLabels && <span className="ml-2 font-mono-code text-[10px] text-ink-subtle">{catalogTotal}</span>}
          </Link>

          {MARKETLY_SECTION_ORDER.map((sectionId) => {
            const section = MARKETLY_SECTIONS[sectionId];
            const counts = taxonomyCounts[sectionId];
            const Icon = SECTION_ICONS[sectionId];
            const sectionActive = state.section === sectionId;
            const sectionAllActive = sectionActive && !state.group && !state.category;
            const allLink = (
              <Link
                href={href({ section: sectionId, group: null, category: null })}
                onClick={close}
                aria-current={sectionAllActive ? "page" : undefined}
                title={!showLabels ? `All ${section.noun} (${counts.total})` : undefined}
                className={cn(
                  "flex items-center justify-between rounded-lg border px-2.5 py-2 font-medium transition-colors",
                  sectionAllActive
                    ? "border-edge-strong bg-surface-secondary text-ink"
                    : "border-transparent text-ink-muted hover:bg-surface-hover hover:text-ink",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon className={cn("h-4 w-4 shrink-0", sectionActive ? "text-accent-text" : "text-ink-subtle")} aria-hidden="true" />
                  {showLabels && <span className="truncate">All {section.noun === "Resources" ? "Others" : section.noun}</span>}
                </span>
                {showLabels && <span className="ml-2 font-mono-code text-[10px] text-ink-subtle">{counts.total}</span>}
              </Link>
            );
            if (!showLabels) return <div key={sectionId}>{allLink}</div>;

            return (
              <div key={sectionId}>
                {allLink}
              <details open={sectionActive || undefined} className="group/section">
                <summary className="ml-6 flex cursor-pointer list-none items-center justify-between rounded-md px-2 py-1 text-[11px] font-medium text-ink-subtle hover:text-ink [&::-webkit-details-marker]:hidden">
                  {section.label} categories
                  <ChevronDown className="h-3.5 w-3.5 transition-transform group-open/section:rotate-180" aria-hidden="true" />
                </summary>
                <div className="mt-1 ml-3 space-y-0.5">
                  {section.groups.map((group) => {
                    const groupActive = sectionActive && state.group === group.slug;
                    const groupOnlyActive = groupActive && !state.category;
                    return (
                      <details key={group.slug} open={groupActive || undefined} className="group/group">
                        <summary className="flex cursor-pointer list-none items-center justify-between rounded-md px-2.5 py-1.5 font-semibold text-ink-muted hover:text-ink [&::-webkit-details-marker]:hidden">
                          <span>{group.label}</span>
                          <span className="flex items-center gap-1.5">
                            <span className="font-mono-code text-[10px] font-normal text-ink-subtle">{counts.groupCounts[group.slug] ?? 0}</span>
                            <ChevronDown className="h-3 w-3 transition-transform group-open/group:rotate-180" aria-hidden="true" />
                          </span>
                        </summary>
                        <ul className="mb-1 ml-3 space-y-0.5 border-l border-edge pl-2" role="list">
                          <li>
                            <Link
                              href={href({ section: sectionId, group: group.slug, category: null })}
                              onClick={close}
                              aria-current={groupOnlyActive ? "page" : undefined}
                              className={cn(
                                "flex items-center justify-between rounded-md px-2 py-1.5 transition-colors",
                                groupOnlyActive ? "bg-accent-soft font-semibold text-accent-text" : "text-ink-muted hover:bg-surface-hover hover:text-ink",
                              )}
                            >
                              All {group.label}
                            </Link>
                          </li>
                          {group.categories.map((slug) => {
                            const info = getCategoryInfo(section, slug);
                            if (!info) return null;
                            const count = counts.categoryCounts[slug] ?? 0;
                            const active = sectionActive && state.category === slug;
                            return (
                              <li key={slug}>
                                <Link
                                  href={href({ section: sectionId, group: group.slug, category: slug })}
                                  onClick={close}
                                  aria-current={active ? "page" : undefined}
                                  className={cn(
                                    "flex items-center justify-between gap-2 rounded-md px-2 py-1.5 transition-colors",
                                    active
                                      ? "bg-accent-soft font-semibold text-accent-text"
                                      : count === 0
                                        ? "text-ink-subtle hover:bg-surface-hover"
                                        : "text-ink-muted hover:bg-surface-hover hover:text-ink",
                                  )}
                                >
                                  <span className="truncate">{info.label}</span>
                                  <span className="shrink-0 font-mono-code text-[10px] text-ink-subtle">{count}</span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </details>
                    );
                  })}
                </div>
              </details>
              </div>
            );
          })}
        </nav>

        {showLabels && (
          <>
            <p className="px-1 text-[11px] leading-relaxed text-ink-subtle">
              Skills, MCP server and plugin categories are assigned automatically from keyword rules; a resource can
              appear in several. Others are grouped by resource type.
            </p>

            <FilterGroup title="Publisher">
              <div className="space-y-0.5">
                {MARKETLY_ORIGINS.map((o) => (
                  <FilterLink key={o} href={href({ origin: o })} active={state.origin === o} onClick={close} block>
                    {MARKETLY_ORIGIN_LABELS[o]}
                  </FilterLink>
                ))}
              </div>
            </FilterGroup>

            <FilterGroup title="Compatibility">
              <div className="flex flex-wrap gap-1.5">
                {SURFACES.map((v) => (
                  <FilterLink key={v} href={href({ surface: v })} active={state.surface === v} onClick={close}>
                    {SURFACE_LABELS[v]}
                  </FilterLink>
                ))}
              </div>
            </FilterGroup>

            <FilterGroup title="Difficulty">
              <div className="grid grid-cols-2 gap-1.5">
                {DIFFICULTIES.map((v) => (
                  <FilterLink key={v} href={href({ difficulty: v })} active={state.difficulty === v} onClick={close}>
                    {DIFFICULTY_LABELS[v]}
                  </FilterLink>
                ))}
              </div>
            </FilterGroup>

            <div className="space-y-1 border-t border-edge pt-4">
              <Link
                href="/products"
                onClick={close}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
              >
                <Boxes className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                Claude Products Guide
              </Link>
              <Link
                href="/discover/compare"
                onClick={close}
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
  };

  return (
    <>
      <aside
        aria-label="Catalogue category sidebar"
        className={cn("hidden shrink-0 transition-[width] duration-200 lg:block", collapsed ? "w-14" : "w-64")}
      >
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-xl border border-edge bg-surface p-3 pr-2.5">
          {sidebarBody(false)}
        </div>
      </aside>

      {mobileOpen && (
        <div role="dialog" aria-modal="true" aria-label="Category and filter drawer" className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-canvas/80 backdrop-blur-xs" onClick={onMobileClose} aria-hidden="true" />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto border-r border-edge bg-surface p-5 shadow-2xl">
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

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-edge pt-4">
      <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">{title}</p>
      <div className="mt-2 px-1">{children}</div>
    </div>
  );
}

function FilterLink({
  href,
  active,
  onClick,
  block,
  children,
}: {
  href: string;
  active: boolean;
  onClick?: () => void;
  block?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      className={cn(
        "text-[11px] font-medium transition-colors",
        block ? "flex rounded-lg px-2.5 py-1.5 text-xs" : "rounded-md border px-2 py-1 text-center",
        active
          ? block
            ? "bg-surface-secondary text-ink"
            : "border-accent-border bg-accent-soft text-accent-text"
          : block
            ? "text-ink-muted hover:bg-surface-hover hover:text-ink"
            : "border-edge bg-surface text-ink-muted hover:border-edge-strong hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}
