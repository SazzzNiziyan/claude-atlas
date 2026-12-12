"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Clock,
  CornerDownLeft,
  ExternalLink,
  Layers,
  Loader2,
  Search,
  ShieldCheck,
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
  { value: "skills", label: "Skills" },
  { value: "mcp", label: "MCP Servers" },
  { value: "plugins", label: "Plugins" },
  { value: "connectors", label: "Connectors" },
  { value: "agents", label: "Agents" },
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
  initialQuery = "",
  onClose,
}: {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<GlobalSearchCategory>("all");
  const [groups, setGroups] = useState<GlobalSearchGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
      setActiveIndex(0);
      const id = requestAnimationFrame(() => inputRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [initialQuery, open]);

  // Lock background page scroll while modal is open and restore exact scrollY on close/unmount
  useEffect(() => {
    if (!open) return;
    const scrollY = window.scrollY;
    const prev = {
      position: document.body.style.position,
      top: document.body.style.top,
      left: document.body.style.left,
      right: document.body.style.right,
      overflowY: document.body.style.overflowY,
    };
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.overflowY = "scroll";

    return () => {
      document.body.style.position = prev.position;
      document.body.style.top = prev.top;
      document.body.style.left = prev.left;
      document.body.style.right = prev.right;
      document.body.style.overflowY = prev.overflowY;
      window.scrollTo(0, scrollY);
    };
  }, [open]);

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

  // Live search & default popular/recent groups from /api/search
  useEffect(() => {
    if (!open) return;

    const trimmed = query.trim();
    const controller = new AbortController();
    const delay = trimmed ? 160 : 20;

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
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [category, open, query]);

  const flatHits = useMemo<GlobalSearchHit[]>(() => {
    return groups.flatMap((g) => g.hits);
  }, [groups]);

  const selectedHit = flatHits[activeIndex] ?? flatHits[0] ?? null;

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
      if (selectedHit) {
        e.preventDefault();
        navigateToHit(selectedHit);
      } else if (query.trim()) {
        e.preventDefault();
        recordRecent(query.trim());
        onClose();
        router.push(`/discover?q=${encodeURIComponent(query.trim())}`);
      }
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center px-3 pt-12 sm:px-4 sm:pt-16"
          role="dialog"
          aria-modal="true"
          aria-label="Global Claude Atlas search"
          onKeyDown={handleKeyDown}
        >
          {/* Backdrop */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Two-Panel Modal Container */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: -8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex max-h-[82dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-edge-strong bg-surface shadow-elevated"
          >
            {/* Top Search Input Bar */}
            <div className="flex shrink-0 items-center gap-3 border-b border-edge px-4 py-3.5">
              <Search className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
              <input
                ref={inputRef}
                id="global-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Skills, MCP servers, plugins, connectors, courses, videos..."
                aria-label="Search across all of Claude Atlas"
                className="w-full bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
              />
              {loading && (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent-text" />
              )}
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover hover:text-ink cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="hidden rounded border border-edge px-2 py-0.5 font-mono-code text-[10px] text-ink-subtle hover:border-edge-strong hover:text-ink sm:inline-block cursor-pointer"
              >
                ESC
              </button>
            </div>

            {/* Category Filter Strip */}
            <div
              className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-edge bg-surface-secondary/60 px-4 py-2"
              role="tablist"
              aria-label="Filter search results by category"
            >
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={category === tab.value}
                  onClick={() => setCategory(tab.value)}
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                    category === tab.value
                      ? "bg-terracotta text-accent-on-solid"
                      : "text-ink-muted hover:bg-surface-hover hover:text-ink",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Desktop Two-Panel Body / Mobile Single-Column with independent internal scroll */}
            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
              {/* LEFT PANEL: Grouped Scrollable Results */}
              <div
                data-testid="global-search-results-scroll"
                className="min-h-0 overflow-y-auto overscroll-contain touch-pan-y border-b border-edge p-3 md:border-r md:border-b-0"
              >
                {!query.trim() && (recentSearches.length > 0 || category === "all") && (
                  <div className="mb-3 space-y-2 border-b border-edge pb-3">
                    {recentSearches.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 px-1">
                        <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                          <Clock className="h-3 w-3" /> Recent
                        </span>
                        {recentSearches.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => setQuery(term)}
                            className="rounded-md border border-edge bg-surface-secondary px-2 py-0.5 text-[11px] text-ink hover:border-terracotta cursor-pointer"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 px-1">
                      <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                        <Sparkles className="h-3 w-3 text-accent-text" /> Try
                      </span>
                      {SUGGESTIONS.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setQuery(term)}
                          className="rounded-full border border-edge bg-surface px-2.5 py-0.5 text-[11px] text-ink-muted hover:border-terracotta hover:text-ink cursor-pointer"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {errorMsg ? (
                  <div className="rounded-xl border border-danger-border bg-danger-soft p-4 text-xs text-danger-text">
                    {errorMsg}
                  </div>
                ) : !loading && flatHits.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-sm font-medium text-ink">
                      No matching results for &ldquo;{query.trim()}&rdquo;
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      Try another keyword or switch category filters above.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {groups.map((grp) => (
                      <div key={grp.category}>
                        <div className="mb-1.5 flex items-center justify-between px-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                            {grp.label}
                          </span>
                          <span className="font-mono-code text-[10px] text-ink-subtle">
                            {grp.hits.length}
                          </span>
                        </div>
                        <ul className="space-y-1">
                          {grp.hits.map((hit) => {
                            const idx = flatHits.findIndex((h) => h.id === hit.id);
                            const active = idx === activeIndex;
                            return (
                              <li key={hit.id}>
                                <button
                                  type="button"
                                  onMouseEnter={() => setActiveIndex(idx)}
                                  onFocus={() => setActiveIndex(idx)}
                                  onClick={() => navigateToHit(hit)}
                                  className={cn(
                                    "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer",
                                    active
                                      ? "bg-accent-soft text-ink"
                                      : "hover:bg-surface-hover text-ink",
                                  )}
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                    <span
                                      className={cn(
                                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-semibold",
                                        active
                                          ? "border-accent-border bg-surface text-accent-text"
                                          : "border-edge bg-surface-secondary text-ink-muted",
                                      )}
                                    >
                                      {hit.title.slice(0, 2).toUpperCase()}
                                    </span>
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-medium text-ink">
                                        {hit.title}
                                      </p>
                                      <p className="truncate text-xs text-ink-muted">
                                        {hit.subtitle}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-2">
                                    {hit.badge && <Badge tone="neutral">{hit.badge}</Badge>}
                                    <ArrowRight className="h-3.5 w-3.5 text-ink-subtle" />
                                  </div>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* RIGHT PANEL: Live Selected Resource Preview (Desktop) */}
              <div className="hidden min-h-0 flex-col justify-between overflow-y-auto overscroll-contain bg-surface-secondary/40 p-5 md:flex">
                {selectedHit ? (
                  <>
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-edge-strong bg-surface text-sm font-bold text-accent-text">
                            {selectedHit.title.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {selectedHit.badge && (
                                <Badge tone="terracotta">{selectedHit.badge}</Badge>
                              )}
                              {selectedHit.verified && (
                                <Badge tone="verified">
                                  <ShieldCheck className="mr-1 inline h-3 w-3" />
                                  Verified
                                </Badge>
                              )}
                            </div>
                            <h3 className="font-editorial mt-1.5 text-xl font-semibold text-ink">
                              {selectedHit.title}
                            </h3>
                          </div>
                        </div>
                      </div>

                      {selectedHit.publisher && (
                        <p className="mt-3 text-xs text-ink-subtle">
                          Publisher / Source:{" "}
                          <span className="font-medium text-ink">{selectedHit.publisher}</span>
                        </p>
                      )}

                      <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                        {selectedHit.description || selectedHit.subtitle}
                      </p>

                      {selectedHit.platforms && selectedHit.platforms.length > 0 && (
                        <div className="mt-4">
                          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
                            <Layers className="h-3 w-3" /> Supported Platforms
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {selectedHit.platforms.map((plat) => (
                              <span
                                key={plat}
                                className="rounded-md border border-edge bg-surface px-2 py-0.5 text-[11px] capitalize text-ink-muted"
                              >
                                {plat}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-edge pt-4">
                      <button
                        type="button"
                        onClick={() => navigateToHit(selectedHit)}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-terracotta px-4 py-2 text-xs font-semibold text-accent-on-solid transition hover:bg-terracotta-dark cursor-pointer"
                      >
                        Open {selectedHit.categoryLabel}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      {selectedHit.externalUrl && (
                        <a
                          href={selectedHit.externalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface px-3 py-2 text-xs font-medium text-ink hover:border-edge-strong"
                        >
                          Source <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="my-auto text-center">
                    <Search className="mx-auto h-6 w-6 text-ink-subtle" />
                    <p className="mt-2 text-xs text-ink-muted">
                      Select any resource on the left to preview its details, supported platforms,
                      and quick actions.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-edge bg-surface-secondary/70 px-4 py-2.5 text-[11px] text-ink-subtle">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <CornerDownLeft className="h-3 w-3" /> Open selected
                </span>
                <span>↑↓ Navigate</span>
                <span>Esc Close</span>
              </div>
              {query.trim() ? (
                <Link
                  href={`/discover?q=${encodeURIComponent(query.trim())}`}
                  onClick={() => {
                    recordRecent(query.trim());
                    onClose();
                  }}
                  className="font-medium text-accent-text hover:underline"
                >
                  Open in Marketly Directory →
                </Link>
              ) : (
                <Link
                  href="/discover"
                  onClick={onClose}
                  className="font-medium text-accent-text hover:underline"
                >
                  Browse Full Catalogue →
                </Link>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
