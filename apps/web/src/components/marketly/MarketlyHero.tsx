"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SectionNav } from "@/components/layout/SectionNav";
import { AeroShardsBackground } from "@/components/marketly/AeroShardsBackground";
import { Breadcrumbs } from "@/components/ui/primitives";
import {
  ArrowRight,
  Bot,
  Code2,
  Compass,
  Cpu,
  Search,
  Sparkles,
  Terminal,
  TrendingUp,
  Wind,
  Wrench,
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
    <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Marketly", href: "/marketly" },
          { label: "Discover" },
        ]}
      />

      <section
        aria-labelledby="marketly-hero-heading"
        className="relative overflow-hidden rounded-2xl border border-edge bg-surface p-6 shadow-[var(--shadow-card)] sm:p-10"
      >
        <AeroShardsBackground />

        <div className="relative z-10 mx-auto max-w-4xl min-w-0 text-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-edge-strong bg-surface/85 px-3.5 py-1 text-xs font-medium text-ink-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-terracotta" />
            <span>Marketly · {totalResources.toLocaleString()} verified ecosystem resources</span>
            <span className="text-ink-subtle" aria-hidden="true">·</span>
            <AnimatePresence mode="wait">
              <motion.span
                key={activePlatform.id}
                initial={prefersReduced ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.3 }}
                className="inline-flex items-center gap-1 font-semibold text-accent-text"
              >
                <ActiveIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {activePlatform.name}
              </motion.span>
            </AnimatePresence>
          </div>

          <h1
            id="marketly-hero-heading"
            className="font-editorial mt-5 text-3xl font-semibold tracking-tight text-ink sm:text-5xl"
          >
            Discover the{" "}
            <span className="text-accent-text">Tools, Resources &amp; Technologies</span> Shaping
            AI
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
            Explore curated AI tools, Skills, MCP servers, plugins, connectors, frameworks, and
            practical technologies to discover what you need and build better projects.
          </p>

          {/* Main Marketplace Search Bar -> Opens Unified Global Search Overlay */}
          <form
            role="search"
            aria-label="Search Marketly ecosystem"
            onSubmit={(e) => {
              e.preventDefault();
              openUnifiedSearch(heroInput.trim());
            }}
            className="mx-auto mt-7 max-w-2xl"
          >
            <div className="flex min-w-0 items-center gap-2 rounded-2xl border border-edge-strong bg-surface p-2 shadow-elevated transition focus-within:border-terracotta">
              <Search
                className="ml-2 h-4 w-4 shrink-0 text-accent-text sm:ml-2.5 sm:h-5 sm:w-5"
                aria-hidden="true"
              />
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

          {/* Popular Search Suggestions */}
          {suggestions.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs text-ink-subtle">Popular:</span>
              {suggestions.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => openUnifiedSearch(term)}
                  className="rounded-full border border-edge bg-surface/85 px-3 py-1 text-xs text-ink-muted transition hover:border-terracotta hover:text-ink cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          )}

          {/* 3 Compact Supporting Sections Connected to Hero */}
          <div className="mx-auto mt-8 grid max-w-5xl gap-4 text-left md:grid-cols-3">
            <Link
              href="/discover"
              className="group rounded-xl border border-edge bg-surface/85 p-5 transition-colors hover:border-terracotta hover:bg-surface"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-text">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Discover AI Tools
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                Explore Skills, MCP servers, plugins, connectors and integrations that extend AI
                capabilities.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink group-hover:text-accent-text">
                Browse directory <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              href="/build"
              className="group rounded-xl border border-edge bg-surface/85 p-5 transition-colors hover:border-terracotta hover:bg-surface"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-text">
                <Wrench className="h-4 w-4" aria-hidden="true" />
                Build with Claude
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                Discover resources that help developers create applications, AI agents, automations
                and practical AI-powered systems.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink group-hover:text-accent-text">
                Open Build Hub <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <a
              href="#recently-added"
              className="group rounded-xl border border-edge bg-surface/85 p-5 transition-colors hover:border-terracotta hover:bg-surface"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-text">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
                Explore What&apos;s Trending
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                Discover recently added resources, useful releases and emerging technologies.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink group-hover:text-accent-text">
                View recent additions <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </a>
          </div>

          <SectionNav
            section="marketly"
            className="mt-8 justify-center border-t border-edge/70 pt-4"
          />
        </div>
      </section>
    </div>
  );
}
