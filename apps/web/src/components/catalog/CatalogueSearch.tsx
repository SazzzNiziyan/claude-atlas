"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, List, Loader2, Search, X } from "lucide-react";
import { Select } from "@/components/ui/primitives";
import {
  buildMarketplaceHref,
  MARKETLY_SORT_HINTS,
  MARKETLY_SORT_LABELS,
  MARKETLY_SORTS,
  type MarketlySort,
  type MarketlyState,
  type MarketplaceMode,
} from "@/lib/marketly/params";
import { cn } from "@/lib/utils";

const SUGGESTION_QUERIES = ["MCP", "Claude Code", "RAG", "GitHub", "Playwright", "n8n"];

export interface CatalogueSearchProps {
  mode: MarketplaceMode;
  state: MarketlyState;
  sortAvailability: Record<MarketlySort, boolean>;
  placeholder?: string;
  viewMode: "grid" | "list";
  onViewModeChange: (mode: "grid" | "list") => void;
}

export function CatalogueSearch({
  mode,
  state,
  sortAvailability,
  placeholder = "Search Skills, Plugins, MCP servers, SDKs, or docs...",
  viewMode,
  onViewModeChange,
}: CatalogueSearchProps) {
  const router = useRouter();
  const initialQuery = state.q;
  const initialSort = sortAvailability[state.sort] ? state.sort : "quality";
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<string>(initialSort);
  const [isNavigating, setIsNavigating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setQuery(initialQuery);
    setIsNavigating(false);
  }, [initialQuery]);

  useEffect(() => {
    setSort(initialSort);
    setIsNavigating(false);
  }, [initialSort]);

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
  }, []);

  useEffect(() => {
    function handleSlashKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (e.key === "/" && !isEditing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleSlashKey);
    return () => document.removeEventListener("keydown", handleSlashKey);
  }, []);

  function navigateWithParams(nextQ: string, nextSort: string) {
    setIsNavigating(true);
    router.push(
      buildMarketplaceHref(mode, state, { q: nextQ, sort: nextSort as MarketlySort, page: 1 }),
    );
  }

  function handleQueryChange(val: string) {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      navigateWithParams(val, sort);
    }, 260);
  }

  function handleClear() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setQuery("");
    navigateWithParams("", sort);
    inputRef.current?.focus();
  }

  function handleSortChange(nextSort: string) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSort(nextSort);
    navigateWithParams(query, nextSort);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    navigateWithParams(query, sort);
  }

  return (
    <div className="space-y-3">
      <form
        role="search"
        aria-label="Filter ecosystem catalogue"
        onSubmit={handleSubmit}
        className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id="catalog-search-input"
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            maxLength={200}
            placeholder={placeholder}
            aria-label="Search ecosystem resources"
            className="h-11 w-full rounded-xl border border-edge-strong bg-surface pr-20 pl-10 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none"
          />

          <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1.5">
            {isNavigating && (
              <Loader2
                className="h-4 w-4 animate-spin text-accent-text"
                aria-label="Updating catalogue"
              />
            )}
            {query.length > 0 ? (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search query"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd className="hidden rounded border border-edge bg-surface-secondary px-1.5 py-0.5 font-mono-code text-[10px] text-ink-subtle sm:inline-block">
                /
              </kbd>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Select
            aria-label="Sort resources"
            value={sort}
            onChange={(e) => handleSortChange(e.target.value)}
            className="h-11 min-w-[180px] rounded-xl border-edge-strong"
            title={MARKETLY_SORT_HINTS[(sortAvailability[sort as MarketlySort] ? sort : "quality") as MarketlySort]}
          >
            {MARKETLY_SORTS.map((opt) => (
              <option key={opt} value={opt} disabled={!sortAvailability[opt]}>
                {MARKETLY_SORT_LABELS[opt]}
                {!sortAvailability[opt] ? " (no reliable data yet)" : ""}
              </option>
            ))}
          </Select>

          <div
            role="group"
            aria-label="Results layout"
            className="inline-flex h-11 items-center rounded-xl border border-edge-strong bg-surface p-1"
          >
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              onClick={() => onViewModeChange("grid")}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer",
                viewMode === "grid"
                  ? "bg-surface-secondary text-ink shadow-xs"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              onClick={() => onViewModeChange("list")}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer",
                viewMode === "list"
                  ? "bg-surface-secondary text-ink shadow-xs"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </form>

      <p className="text-[11px] text-ink-subtle">{MARKETLY_SORT_HINTS[(sortAvailability[sort as MarketlySort] ? sort : "quality") as MarketlySort]}</p>

      {/* Suggestion Chips when query is empty */}
      {!query && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-ink-subtle">Try:</span>
          {SUGGESTION_QUERIES.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setQuery(term);
                navigateWithParams(term, sort);
              }}
              className="rounded-md border border-edge bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-muted transition-colors hover:border-edge-strong hover:bg-surface-hover hover:text-ink cursor-pointer"
            >
              {term}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
