import Link from "next/link";
import { ChevronDown, Layers } from "lucide-react";
import { buildMarketlyHref, type MarketlyState } from "@/lib/marketly/params";
import { getCategoryInfo, MARKETLY_SECTIONS } from "@/lib/marketly/taxonomy";
import { cn } from "@/lib/utils";

/**
 * Hierarchical, section-specific category navigation (group -> category).
 * Uses native <details> so groups expand without client JavaScript; the group
 * containing the active selection is open by default.
 */
export function MarketlyCategorySidebar({
  state,
  sectionTotal,
  categoryCounts,
  groupCounts,
}: {
  state: MarketlyState;
  sectionTotal: number;
  categoryCounts: Record<string, number>;
  groupCounts: Record<string, number>;
}) {
  const section = MARKETLY_SECTIONS[state.section];
  // Category changes keep search, sort and origin but reset pagination.
  const base = { section: state.section, q: state.q, sort: state.sort, origin: state.origin };
  const allActive = !state.group && !state.category;

  const body = (
    <nav aria-label={`${section.label} categories`} className="space-y-1 text-xs">
      <Link
        href={buildMarketlyHref(base)}
        aria-current={allActive ? "page" : undefined}
        className={cn(
          "flex items-center justify-between rounded-lg border px-2.5 py-2 font-medium transition-colors",
          allActive
            ? "border-edge-strong bg-surface-secondary text-ink"
            : "border-transparent text-ink-muted hover:bg-surface-hover hover:text-ink",
        )}
      >
        <span className="flex items-center gap-2">
          <Layers className={cn("h-4 w-4", allActive ? "text-accent-text" : "text-ink-subtle")} aria-hidden="true" />
          All {section.noun}
        </span>
        <span className="font-mono-code text-[10px] text-ink-subtle">{sectionTotal}</span>
      </Link>

      {section.groups.map((group) => {
        const groupActive = state.group === group.slug && !state.category;
        const containsActive = state.group === group.slug;
        return (
          <details key={group.slug} open={containsActive || undefined} className="group/details">
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-2.5 py-2 font-semibold uppercase tracking-wider text-[11px] text-ink-subtle hover:text-ink [&::-webkit-details-marker]:hidden">
              <span>{group.label}</span>
              <span className="flex items-center gap-1.5">
                <span className="font-mono-code text-[10px] font-normal normal-case">{groupCounts[group.slug] ?? 0}</span>
                <ChevronDown className="h-3.5 w-3.5 transition-transform group-open/details:rotate-180" aria-hidden="true" />
              </span>
            </summary>
            <ul className="mb-1 ml-2 space-y-0.5 border-l border-edge pl-2" role="list">
              <li>
                <Link
                  href={buildMarketlyHref(base, { group: group.slug, category: null })}
                  aria-current={groupActive ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between rounded-md px-2 py-1.5 transition-colors",
                    groupActive
                      ? "bg-accent-soft font-semibold text-accent-text"
                      : "text-ink-muted hover:bg-surface-hover hover:text-ink",
                  )}
                >
                  <span>All {group.label}</span>
                </Link>
              </li>
              {group.categories.map((slug) => {
                const info = getCategoryInfo(section, slug);
                if (!info) return null;
                const count = categoryCounts[slug] ?? 0;
                const active = state.category === slug;
                return (
                  <li key={slug}>
                    <Link
                      href={buildMarketlyHref(base, { group: group.slug, category: slug })}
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
      <p className="px-2.5 pt-3 text-[11px] leading-relaxed text-ink-subtle">
        {section.classification === "type"
          ? "Grouped by resource type."
          : "Categories are assigned automatically from keyword rules on each listing's name, tags and description. A resource can appear in several categories."}
      </p>
    </nav>
  );

  return (
    <aside className="lg:w-64 lg:shrink-0">
      {/* Mobile/tablet: collapsible panel */}
      <details className="rounded-xl border border-edge bg-surface p-3 lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
          Categories
          <ChevronDown className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
        </summary>
        <div className="mt-3">{body}</div>
      </details>
      {/* Desktop: sticky sidebar */}
      <div className="hidden rounded-xl border border-edge bg-surface p-3 lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
        {body}
      </div>
    </aside>
  );
}
