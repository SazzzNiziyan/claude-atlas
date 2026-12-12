"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bot,
  Code2,
  Cpu,
  Search,
  Sparkles,
  Terminal,
  Wind,
} from "lucide-react";

export interface SupportedPlatformIdentity {
  id: string;
  name: string;
  count: number;
  query: string;
}

const PLATFORM_ICONS: Record<string, typeof Terminal> = {
  "claude-code": Terminal,
  claude: Sparkles,
  cursor: Code2,
  gemini: Cpu,
  windsurf: Wind,
  "openai-codex": Bot,
  chatgpt: Bot,
};

export function MarketlyHero({
  platforms,
  suggestions,
  totalResources,
}: {
  platforms: SupportedPlatformIdentity[];
  suggestions: string[];
  totalResources: number;
}) {
  const prefersReduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [heroInput, setHeroInput] = useState("");

  useEffect(() => {
    if (prefersReduced || platforms.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % platforms.length);
    }, 2200);
    return () => clearInterval(timer);
  }, [platforms.length, prefersReduced]);

  const activePlatform = platforms[index] ?? platforms[0] ?? {
    id: "claude-code",
    name: "Claude Code",
    count: totalResources,
    query: "Claude Code",
  };
  const ActiveIcon = PLATFORM_ICONS[activePlatform.id] ?? Terminal;

  function openUnifiedSearch(initialQuery = "") {
    window.dispatchEvent(
      new CustomEvent("atlas:open-search", {
        detail: { initialQuery },
      }),
    );
  }

  return (
    <section
      aria-labelledby="marketly-hero-heading"
      className="relative overflow-hidden border-b border-edge bg-canvas px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
      style={{
        backgroundImage:
          "radial-gradient(color-mix(in srgb, var(--border-strong) 45%, transparent) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {/* Restrained radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto h-72 max-w-2xl -translate-y-1/2 rounded-full bg-terracotta/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-4xl text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-edge-strong bg-surface/80 px-3.5 py-1 text-xs font-medium text-ink-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-terracotta" />
          Marketly · {totalResources.toLocaleString()} verified ecosystem resources
        </p>

        <h1
          id="marketly-hero-heading"
          className="font-editorial mt-6 text-4xl font-semibold tracking-tight text-ink sm:text-6xl"
        >
          Find the best tools for
        </h1>

        {/* Fixed-height rotating identity container to prevent layout shift */}
        <div
          className="mt-3 flex min-h-[3.5rem] items-center justify-center sm:min-h-[4.25rem]"
          aria-live="polite"
        >
          <AnimatePresence mode="wait">
            <motion.button
              key={activePlatform.id}
              type="button"
              onClick={() => openUnifiedSearch(activePlatform.query)}
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-3 rounded-2xl border border-edge-strong bg-surface/90 px-5 py-2.5 shadow-sm transition hover:border-terracotta cursor-pointer"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent-text sm:h-9 sm:w-9">
                <ActiveIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-editorial text-2xl font-semibold text-accent-text sm:text-4xl">
                {activePlatform.name}
              </span>
              <span className="hidden rounded-md border border-edge bg-surface-secondary px-2 py-0.5 font-mono-code text-[11px] text-ink-subtle sm:inline-block">
                {activePlatform.count} tools
              </span>
            </motion.button>
          </AnimatePresence>
        </div>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
          Discover Skills, MCP servers, plugins, connectors and AI tools for the platforms you use.
        </p>

        {/* Main Marketplace Search Bar -> Opens Unified Global Search Overlay */}
        <form
          role="search"
          aria-label="Search Marketly ecosystem"
          onSubmit={(e) => {
            e.preventDefault();
            openUnifiedSearch(heroInput.trim());
          }}
          className="mx-auto mt-8 max-w-2xl"
        >
          <div className="flex min-w-0 items-center gap-2 rounded-2xl border border-edge-strong bg-surface p-2 shadow-elevated transition focus-within:border-terracotta">
            <Search className="ml-2 h-4 w-4 shrink-0 text-accent-text sm:ml-2.5 sm:h-5 sm:w-5" aria-hidden="true" />
            <input
              type="search"
              value={heroInput}
              onClick={() => openUnifiedSearch(heroInput.trim())}
              onChange={(e) => setHeroInput(e.target.value)}
              placeholder="Search Skills, MCP servers, plugins, connectors and AI tools..."
              aria-label="Search Skills, MCP servers, plugins, connectors and AI tools"
              className="h-10 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none sm:text-base"
            />
            <kbd className="hidden shrink-0 rounded-md border border-edge bg-surface-secondary px-2 py-1 font-mono-code text-[11px] text-ink-subtle sm:inline-block">
              Ctrl K
            </kbd>
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center rounded-xl bg-terracotta px-4 text-xs font-semibold text-accent-on-solid transition hover:bg-terracotta-dark sm:px-5 sm:text-sm cursor-pointer"
            >
              Search
            </button>
          </div>
        </form>

        {/* Real Suggested Searches */}
        {suggestions.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-ink-subtle">Suggested:</span>
            {suggestions.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => openUnifiedSearch(term)}
                className="rounded-full border border-edge bg-surface/80 px-3 py-1 text-xs text-ink-muted transition hover:border-terracotta hover:text-ink cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
