"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Clock,
  CornerDownLeft,
  Loader2,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import type {
  GlobalSearchCategory,
  GlobalSearchGroup,
  GlobalSearchHit,
} from "@/lib/global-search";
import { cn } from "@/lib/utils";

const RECENT_KEY = "atlas-recent-searches";
const SUGGESTIONS = ["Blender", "Claude Code", "MCP", "LangGraph", "RAG", "n8n"];

const CATEGORY_TABS: Array<{ value: GlobalSearchCategory; label: string }> = [
  { value: "all", label: "All" },
  { value: "mcp", label: "MCP Servers" },
  { value: "skills", label: "Skills" },
  { value: "plugins", label: "Plugins" },
  { value: "courses", label: "Courses" },
  { value: "tutorials", label: "Tutorials" },
  { value: "videos", label: "Videos" },
  { value: "build", label: "Build" },
  { value: "creative", label: "Creative Studio" },
  { value: "automation", label: "Automation" },
  { value: "community", label: "Community" },
];

export function GlobalSearchCommand({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<GlobalSearchCategory>("all");
  const [groups, setGroups] = useState<GlobalSearchGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed.filter((s) => typeof s === "string").slice(0, 5));
        }
      }
    } catch {
      setRecentSearches([]);
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      const id = requestAnimationFrame(() => inputRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [open]);

  // Debounced live fetch across /api/search
  useEffect(() => {
    if (!open) return;

    const trimmed = query.trim();
    if (!trimmed && category === "all") {
      setGroups([]);
      setLoading(false);
      setErrorMsg(null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const sp = new URLSearchParams();
        if (trimmed) sp.set("q", trimmed);
        if (category !== "all") sp.set("category", category);
        const res = await fetch(`/api/search?${sp.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Search failed (${res.status})`);
        const data = (await res.json()) as { groups?: GlobalSearchGroup[] };
        setGroups(data.groups ?? []);
        setActiveIndex(0);
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setErrorMsg("Search could not complete. Please retry.");
          setGroups([]);
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [category, open, query]);

  const flatHits = useMemo<GlobalSearchHit[]>(() => {
    return groups.flatMap((g) => g.hits);
  }, [groups]);

  const recordRecent = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(
        0,
        5,
      );
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const navigateToHit = useCallback(
    (hit: GlobalSearchHit) => {
      if (query.trim()) recordRecent(query.trim());
      onClose();
      router.push(hit.href);
    },
    [onClose, query, recordRecent, router],
  );

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flatHits.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flatHits.length);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flatHits.length > 0) {
        setActiveIndex((prev) => (prev - 1 + flatHits.length) % flatHits.length);
      }
      return;
    }
    if (e.key === "Enter") {
      if (flatHits[activeIndex]) {
        e.preventDefault();
        navigateToHit(flatHits[activeIndex]);
      } else if (query.trim()) {
        e.preventDefault();
        recordRecent(query.trim());
        onClose();
        router.push(`/discover?q=${encodeURIComponent(query.trim())}`);
      }
    }
  }

  const transition = prefersReduced
    ? { duration: 0.01 }
    : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-12 sm:px-6 sm:pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="Global Claude Atlas search"
          onKeyDown={handleKeyDown}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={transition}
            className="fixed inset-0 bg-canvas/80 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Command Palette Container */}
          <motion.div
            id="global-search-dialog"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
            transition={transition}
            className="relative z-10 flex max-h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-edge-strong bg-surface shadow-2xl"
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 border-b border-edge px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
              <input
                ref={inputRef}
                id="navbar-search-input"
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Marketly, Skills, Courses, Videos, Build & Creative Studio..."
                aria-label="Search across all of Claude Atlas"
                className="h-9 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
              />
              {loading && (
                <Loader2
                  className="h-4 w-4 shrink-0 animate-spin text-accent-text"
                  aria-label="Searching"
                />
              )}
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search text"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover hover:text-ink cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-edge bg-surface-secondary px-2.5 text-xs font-medium text-ink-muted hover:border-edge-strong hover:text-ink cursor-pointer"
              >
                <span className="hidden sm:inline">Esc</span>
                <X className="h-3.5 w-3.5 sm:hidden" aria-hidden="true" />
              </button>
            </div>

            {/* Category Filter Chips */}
            <div
              role="tablist"
              aria-label="Filter global search by category"
              className="flex items-center gap-1.5 overflow-x-auto border-b border-edge bg-surface-secondary px-4 py-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {CATEGORY_TABS.map((tab) => {
                const active = category === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(tab.value)}
                    className={cn(
                      "shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                      active
                        ? "border-accent bg-accent text-on-accent"
                        : "border-edge bg-surface text-ink-muted hover:border-edge-strong hover:text-ink",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Results & Suggestions Body */}
            <div className="flex-1 overflow-y-auto p-4">
              {errorMsg && (
                <div className="rounded-xl border border-danger-border bg-danger-soft p-4 text-xs text-danger">
                  {errorMsg}
                </div>
              )}

              {!query.trim() && category === "all" && (
                <div className="space-y-5">
                  {recentSearches.length > 0 && (
                    <div>
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        Recent Searches
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {recentSearches.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => setQuery(term)}
                            className="rounded-lg border border-edge bg-surface-secondary px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-edge-strong hover:bg-surface-hover cursor-pointer"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                      <Sparkles className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                      Try Searching For
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {SUGGESTIONS.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setQuery(term)}
                          className="rounded-lg border border-edge bg-surface-secondary px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-edge-strong hover:bg-surface-hover hover:text-ink cursor-pointer"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {(query.trim() || category !== "all") &&
                !loading &&
                !errorMsg &&
                groups.length === 0 && (
                  <div className="py-10 text-center">
                    <p className="font-editorial text-lg font-semibold text-ink">
                      No matching results found
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      Try another keyword or switch category tabs above.
                    </p>
                  </div>
                )}

              {groups.length > 0 && (
                <div className="space-y-5">
                  {groups.map((grp) => (
                    <section key={grp.category} aria-label={grp.label}>
                      <div className="mb-2 flex items-center justify-between px-1">
                        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                          {grp.label}
                        </h3>
                        <span className="font-mono-code text-[10px] text-ink-subtle">
                          {grp.hits.length}
                        </span>
                      </div>
                      <ul className="space-y-1">
                        {grp.hits.map((hit) => {
                          const flatIdx = flatHits.indexOf(hit);
                          const isActive = flatIdx === activeIndex;
                          return (
                            <li key={hit.id}>
                              <button
                                type="button"
                                onMouseEnter={() => setActiveIndex(flatIdx)}
                                onClick={() => navigateToHit(hit)}
                                className={cn(
                                  "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                                  isActive
                                    ? "border-edge-strong bg-surface-secondary"
                                    : "border-transparent hover:bg-surface-hover",
                                )}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="truncate text-sm font-medium text-ink">
                                      {hit.title}
                                    </span>
                                    {hit.badge && (
                                      <Badge tone="neutral" className="px-1.5 py-0 text-[10px]">
                                        {hit.badge}
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                                    {hit.subtitle}
                                  </p>
                                </div>
                                <ArrowRight
                                  className={cn(
                                    "h-3.5 w-3.5 shrink-0 transition-transform",
                                    isActive ? "translate-x-0.5 text-accent-text" : "text-ink-subtle",
                                  )}
                                  aria-hidden="true"
                                />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </div>

            {/* Keyboard Hint Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-edge bg-surface-secondary px-4 py-2 text-[11px] text-ink-subtle">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="rounded border border-edge bg-surface px-1.5 py-0.5 font-mono-code text-[10px]">
                    ↑↓
                  </kbd>
                  Navigate
                </span>
                <span className="inline-flex items-center gap-1">
                  <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                  Open
                </span>
              </div>
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    recordRecent(query.trim());
                    onClose();
                    router.push(`/discover?q=${encodeURIComponent(query.trim())}`);
                  }}
                  className="font-medium text-accent-text hover:underline cursor-pointer"
                >
                  Open full Marketly results for &ldquo;{query.trim()}&rdquo; &rarr;
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
