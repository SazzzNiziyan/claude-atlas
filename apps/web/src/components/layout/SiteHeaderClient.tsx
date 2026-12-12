"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  Compass,
  Cpu,
  Menu,
  Search,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { ThemeSelector } from "@/components/theme/ThemeProvider";

export interface NavItem {
  label: string;
  href: string;
  description: string;
}

export interface NavGroup {
  id: string;
  label: string;
  matchPrefixes: string[];
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "explore",
    label: "Explore",
    matchPrefixes: ["/discover?type=", "/products"],
    items: [
      { label: "Claude Products", href: "/products", description: "Claude, Cowork, Code, Managed Agents, SDK & Hooks" },
      { label: "Skills", href: "/discover?type=skill", description: "Instructional SKILL.md playbooks for Claude" },
      { label: "Plugins", href: "/discover?type=plugin", description: "Official and verified IDE & workflow plugins" },
      { label: "MCP Servers", href: "/discover?type=mcp", description: "Model Context Protocol data & tool servers" },
      { label: "Connectors", href: "/discover?type=connector", description: "SaaS, database, and webhook connectors" },
      { label: "Agents", href: "/discover?type=agent", description: "Autonomous single and multi-agent systems" },
    ],
  },
  {
    id: "learn",
    label: "Learn",
    matchPrefixes: ["/learn", "/mastery"],
    items: [
      { label: "Courses & Academy", href: "/learn", description: "Editorial guides and official Claude Academy courses" },
      { label: "Tutorials", href: "/learn?type=tutorial", description: "Hands-on technical walkthroughs & quizzes" },
      { label: "Learning Paths", href: "/videos/learning-paths", description: "Step-by-step beginner to advanced tracks" },
      { label: "Documentation", href: "/discover?type=documentation", description: "Official Anthropic & Claude Code docs" },
      { label: "Prompt & Cost Mastery", href: "/mastery", description: "Context budgets, caching, and token optimization" },
    ],
  },
  {
    id: "discover",
    label: "Discover",
    matchPrefixes: ["/discover", "/assistant", "/creative-studio"],
    items: [
      { label: "Tools Directory", href: "/discover", description: "Browse verified Skills, MCP servers, docs & repos" },
      { label: "Official Resources", href: "/products#official-resources", description: "Direct portal links to Docs, Blog, Academy & Cookbook" },
      { label: "Creative Studio", href: "/creative-studio", description: "13 creative disciplines: motion, film, 3D, audio & design" },
      { label: "Workflows", href: "/automation", description: "Production n8n, webhook, and multi-agent flows" },
      { label: "Compare Tools", href: "/discover/compare", description: "Side-by-side capability & surface matrices" },
      { label: "AI Assistant", href: "/assistant", description: "Citation-grounded RAG knowledge assistant" },
    ],
  },
  {
    id: "build",
    label: "Build",
    matchPrefixes: ["/development", "/automation", "/build"],
    items: [
      { label: "Builder Utilities", href: "/build", description: "MCP Config Generator, SKILL.md Explorer & Cost Estimator" },
      { label: "Engineering Hub", href: "/development", description: "Claude Code, full-stack, SDKs, MCP & pgvector RAG" },
      { label: "Claude Code Guide", href: "/products/claude-code", description: "Terminal engineering, Hooks, Subagents & Review" },
      { label: "Agent SDK", href: "/products/claude-agent-sdk", description: "Official Python & TypeScript autonomous agent SDKs" },
      { label: "Automation Library", href: "/automation", description: "n8n pipelines, browser QA, and webhooks" },
    ],
  },
  {
    id: "videos",
    label: "Videos",
    matchPrefixes: ["/videos"],
    items: [
      { label: "YouTube Learning Hub", href: "/videos", description: "Featured workshops and official Anthropic talks" },
      { label: "Playlists", href: "/videos/playlists", description: "Curated multi-episode video series" },
      { label: "Creators", href: "/videos/creators", description: "Official & trusted community educators" },
      { label: "Video Categories", href: "/videos/topics", description: "Browse by Claude, RAG, MCP, or Creative AI" },
    ],
  },
  {
    id: "community",
    label: "Community",
    matchPrefixes: ["/community", "/marketplace"],
    items: [
      { label: "Discussions", href: "/community", description: "Community threads, reviews, and Q&A" },
      { label: "Marketplace", href: "/marketplace", description: "Community tools, agents, and workflows" },
      { label: "Submit Resource", href: "/marketplace/submit", description: "Submit tools for human review & verification" },
    ],
  },
];

interface SiteHeaderClientProps {
  user: {
    name?: string | null;
    username?: string | null;
  } | null;
  isAdminOrMod: boolean;
  signOutAction: () => Promise<void>;
}

export function SiteHeaderClient({
  user,
  isAdminOrMod,
  signOutAction,
}: SiteHeaderClientProps) {
  const pathname = usePathname();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedMobileGroup, setExpandedMobileGroup] = useState<string | null>("explore");
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpenMenuId(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleOutside(e: PointerEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenMenuId(null);
        setMobileOpen(false);
      }
    }
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  function isGroupActive(group: NavGroup): boolean {
    if (!pathname) return false;
    return group.matchPrefixes.some((prefix) => {
      const base = prefix.split("?")[0];
      return base !== "/" && (pathname === base || pathname.startsWith(`${base}/`));
    });
  }

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-[var(--z-header)] border-b border-edge bg-canvas/95 backdrop-blur-sm"
    >
      <div className="border-b border-edge bg-elevated px-4 py-1 text-center text-xs text-ink-muted">
        Independent educational platform &amp; community ecosystem —{" "}
        <strong className="font-semibold text-ink">
          not an official Anthropic product
        </strong>
        .
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg py-0.5"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-on-accent shadow-xs">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-editorial text-lg font-semibold tracking-tight text-ink sm:text-xl">
            Claude Atlas
          </span>
        </Link>

        {/* Desktop Single-Line Mega-Dropdown Nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-0.5 lg:flex"
        >
          {NAV_GROUPS.map((group) => {
            const isOpen = openMenuId === group.id;
            const active = isGroupActive(group);
            return (
              <div key={group.id} className="relative">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpenMenuId(isOpen ? null : group.id)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setOpenMenuId(group.id);
                    }
                  }}
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    active || isOpen
                      ? "bg-accent-soft text-accent-text"
                      : "text-ink-muted hover:bg-muted hover:text-ink"
                  }`}
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <div
                    role="menu"
                    aria-label={`${group.label} submenu`}
                    className="absolute left-0 top-full z-[var(--z-dropdown)] mt-2 w-72 rounded-xl border border-edge bg-surface p-2 shadow-[var(--shadow-elevated)]"
                  >
                    {group.items.map((item) => (
                      <Link
                        key={item.label}
                        role="menuitem"
                        href={item.href}
                        onClick={() => setOpenMenuId(null)}
                        className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-elevated focus-visible:bg-elevated"
                      >
                        <span className="block text-sm font-medium text-ink">
                          {item.label}
                        </span>
                        <span className="mt-0.5 block text-xs leading-snug text-ink-muted">
                          {item.description}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Right Utility Controls: Search, Theme, Account, Mobile Drawer Trigger */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/videos/search"
            aria-label="Search Claude Atlas"
            className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border border-edge-strong bg-surface px-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-elevated hover:text-ink xl:px-3"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span className="hidden xl:inline">Search</span>
          </Link>

          <div className="hidden sm:block">
            <ThemeSelector variant="compact" />
          </div>

          {user ? (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                href="/dashboard"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-edge-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-elevated"
              >
                <BookOpen className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                Dashboard
              </Link>
              {isAdminOrMod && (
                <Link
                  href="/admin"
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-accent-border bg-accent-soft px-3 text-xs font-medium text-accent-text hover:opacity-90"
                >
                  <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                  Admin
                </Link>
              )}
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="inline-flex h-9 items-center whitespace-nowrap rounded-lg px-2.5 text-xs font-medium text-ink-muted hover:bg-muted hover:text-ink cursor-pointer"
                >
                  Sign out
                </button>
              </form>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                href="/auth/signin"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-edge-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-elevated"
              >
                <UserCheck className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                Sign in
              </Link>
              <Link
                href="/marketplace/submit"
                className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-accent px-3 text-xs font-medium text-on-accent hover:bg-accent-hover xl:inline-flex"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Submit
              </Link>
            </div>
          )}

          {/* Mobile & Tablet Hamburger Trigger */}
          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-edge-strong bg-surface text-ink hover:bg-elevated lg:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="max-h-[calc(100vh-7rem)] overflow-y-auto border-t border-edge bg-surface px-4 py-4 shadow-[var(--shadow-elevated)] lg:hidden"
        >
          <form action="/videos/search" method="GET" className="mb-4 flex gap-2">
            <label htmlFor="mobile-nav-search" className="sr-only">
              Search Claude Atlas
            </label>
            <input
              id="mobile-nav-search"
              name="q"
              placeholder="Search skills, MCP servers, Academy, videos..."
              className="h-11 min-w-0 flex-1 rounded-lg border border-edge-strong bg-elevated px-3 text-sm text-ink placeholder:text-ink-subtle"
            />
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-on-accent cursor-pointer"
            >
              Search
            </button>
          </form>

          <nav aria-label="Mobile navigation sections" className="space-y-1">
            {NAV_GROUPS.map((group) => {
              const expanded = expandedMobileGroup === group.id;
              return (
                <div key={group.id} className="rounded-lg border border-edge bg-elevated/60">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() =>
                      setExpandedMobileGroup(expanded ? null : group.id)
                    }
                    className="flex min-h-11 w-full items-center justify-between px-3.5 py-2.5 text-left text-sm font-semibold text-ink cursor-pointer"
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-ink-muted transition-transform ${
                        expanded ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {expanded && (
                    <div className="space-y-1 border-t border-edge px-2 py-2">
                      {group.items.map((item) => (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          className="block rounded-md px-3 py-2.5 text-sm text-ink-muted hover:bg-surface hover:text-ink"
                        >
                          <span className="block font-medium text-ink">{item.label}</span>
                          <span className="block text-xs text-ink-muted">{item.description}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="mt-4 space-y-3 border-t border-edge pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Theme
              </span>
              <ThemeSelector variant="compact" />
            </div>

            {user ? (
              <div className="grid gap-2 sm:grid-cols-3">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink"
                >
                  Dashboard
                </Link>
                {isAdminOrMod && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-accent-border bg-accent-soft px-4 text-sm font-medium text-accent-text"
                  >
                    Admin Console
                  </Link>
                )}
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-edge px-4 text-sm font-medium text-ink-muted cursor-pointer"
                  >
                    Sign out
                  </button>
                </form>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/auth/signin"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink"
                >
                  Sign in
                </Link>
                <Link
                  href="/marketplace/submit"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent"
                >
                  Submit Resource
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
