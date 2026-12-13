"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, List, Loader2, Search, X } from "lucide-react";
import { Select } from "@/components/ui/primitives";
import {
  MarketlyListingCard,
  type MarketlyListingData,
} from "@/components/marketly/MarketlyListingCard";
import {
  buildMarketlyHref,
  MARKETLY_ORIGIN_LABELS,
  MARKETLY_ORIGINS,
  MARKETLY_SORT_HINTS,
  MARKETLY_SORT_LABELS,
  MARKETLY_SORTS,
  type MarketlyOrigin,
  type MarketlySort,
  type MarketlyState,
} from "@/lib/marketly/params";
import { cn } from "@/lib/utils";

const VIEW_STORAGE_KEY = "atlas-marketly-view";

export function MarketlyDirectoryClient({
  state,
  items,
  sortAvailability,
  sectionNoun,
}: {
  state: MarketlyState;
  items: MarketlyListingData[];
  sortAvailability: Record<MarketlySort, boolean>;
  sectionNoun: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(state.q);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [pending, setPending] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setQuery(state.q);
    setPending(false);
  }, [state.q, state.sort, state.origin, state.category, state.group, state.page]);

  useEffect(() => {
    const stored = window.localStorage.getItem(VIEW_STORAGE_KEY);
    if (stored === "grid" || stored === "list") setView(stored);
  }, []);

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
  }, []);

  function go(overrides: Partial<MarketlyState>) {
    setPending(true);
    router.push(buildMarketlyHref(state, { ...overrides, page: 1 }));
  }

  function onQueryChange(value: string) {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => go({ q: value }), 300);
  }

  function changeView(next: "grid" | "list") {
    setView(next);
    window.localStorage.setItem(VIEW_STORAGE_KEY, next);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <form
          role="search"
          className="relative min-w-0 flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (debounceRef.current) clearTimeout(debounceRef.current);
            go({ q: query });
          }}
        >
          <label htmlFor="marketly-search" className="sr-only">
            Search {sectionNoun}
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent-text" aria-hidden="true" />
          <input
            id="marketly-search"
            type="search"
            value={query}
            maxLength={200}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={`Search ${sectionNoun.toLowerCase()}...`}
            className="h-10 w-full rounded-lg border border-edge-strong bg-surface pl-9 pr-9 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
          />
          {pending ? (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-ink-subtle" aria-hidden="true" />
          ) : (
            query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  go({ q: "" });
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-subtle hover:text-ink cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="marketly-sort">Sort</label>
          <Select
            id="marketly-sort"
            value={sortAvailability[state.sort] ? state.sort : "quality"}
            onChange={(e) => go({ sort: e.target.value as MarketlySort })}
            className="h-10 text-xs"
            title={MARKETLY_SORT_HINTS[state.sort]}
          >
            {MARKETLY_SORTS.map((s) => (
              <option key={s} value={s} disabled={!sortAvailability[s]}>
                {MARKETLY_SORT_LABELS[s]}
                {!sortAvailability[s] ? " (no reliable data yet)" : ""}
              </option>
            ))}
          </Select>
          <label className="sr-only" htmlFor="marketly-origin">Publisher</label>
          <Select
            id="marketly-origin"
            value={state.origin}
            onChange={(e) => go({ origin: e.target.value as MarketlyOrigin })}
            className="h-10 text-xs"
          >
            {MARKETLY_ORIGINS.map((o) => (
              <option key={o} value={o}>
                {MARKETLY_ORIGIN_LABELS[o]}
              </option>
            ))}
          </Select>
          <div className="flex rounded-lg border border-edge-strong bg-surface p-0.5" role="group" aria-label="Layout">
            {(["grid", "list"] as const).map((mode) => {
              const Icon = mode === "grid" ? LayoutGrid : List;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => changeView(mode)}
                  aria-pressed={view === mode}
                  aria-label={mode === "grid" ? "Grid view" : "List view"}
                  className={cn(
                    "inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer",
                    view === mode ? "bg-surface-secondary text-accent-text" : "text-ink-subtle hover:text-ink",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <p className="text-[11px] text-ink-subtle">{MARKETLY_SORT_HINTS[sortAvailability[state.sort] ? state.sort : "quality"]}</p>

      <div
        className={cn(
          view === "grid" ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3" : "flex flex-col gap-3",
          pending && "opacity-60 transition-opacity",
        )}
        aria-busy={pending}
      >
        {items.map((item) => (
          <MarketlyListingCard key={item.tool.slug} data={item} layout={view} />
        ))}
      </div>
    </div>
  );
}
