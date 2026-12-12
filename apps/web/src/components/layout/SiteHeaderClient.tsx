"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import {
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { NavigationDrawer } from "@/components/layout/NavigationDrawer";
import {
  isPrimaryDestinationActive,
  PRIMARY_NAV_ITEMS,
} from "@/components/layout/navigation-config";
import { ThemeSelector } from "@/components/theme/ThemeProvider";
import { cn } from "@/lib/utils";

interface SiteHeaderClientProps {
  user: { name?: string | null; username?: string | null } | null;
  isAdminOrMod: boolean;
  signOutAction: () => Promise<void>;
}

export function SiteHeaderClient({
  user,
  isAdminOrMod,
  signOutAction,
}: SiteHeaderClientProps) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);

  const searchTriggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const shouldReturnFocusRef = useRef(false);

  const closeSearch = useCallback((returnFocus = false) => {
    shouldReturnFocusRef.current = returnFocus;
    setSearchOpen(false);
  }, []);

  const openSearch = useCallback(() => {
    setMobileOpen(false);
    setSearchOpen(true);
  }, []);

  // Sync focus when expandable search mounts or closes
  useEffect(() => {
    if (searchOpen) {
      const id = requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
      return () => cancelAnimationFrame(id);
    }
    if (shouldReturnFocusRef.current) {
      shouldReturnFocusRef.current = false;
      const id = requestAnimationFrame(() => {
        searchTriggerRef.current?.focus();
      });
      return () => cancelAnimationFrame(id);
    }
  }, [searchOpen]);

  // Scroll-responsive subtle height & surface elevation
  useEffect(() => {
    function handleScroll() {
      const next = window.scrollY > 16;
      setScrolled((prev) => (prev === next ? prev : next));
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Automatically collapse overlays after route transitions
  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // Global keyboard shortcuts: Ctrl/Cmd+K for search, Escape to close open menus/search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (searchOpen) {
          closeSearch(true);
        } else {
          openSearch();
        }
        return;
      }

      if (e.key === "Escape") {
        if (searchOpen) {
          closeSearch(true);
        }
        if (mobileOpen) {
          setMobileOpen(false);
        }
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [closeSearch, mobileOpen, openSearch, searchOpen]);

  // Close expanded search on outside pointer down
  useEffect(() => {
    if (!searchOpen) return;
    function handlePointerDown(e: PointerEvent) {
      const target = e.target as Node | null;
      if (
        target &&
        searchContainerRef.current &&
        !searchContainerRef.current.contains(target) &&
        !searchTriggerRef.current?.contains(target)
      ) {
        closeSearch(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [closeSearch, searchOpen]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    closeSearch(false);
    setMobileOpen(false);
    router.push(trimmed ? `/discover?q=${encodeURIComponent(trimmed)}` : "/discover");
  }

  const navIndicatorTransition = prefersReduced
    ? { duration: 0.01 }
    : { type: "spring" as const, stiffness: 520, damping: 38, mass: 0.8 };

  const searchExpandTransition = prefersReduced
    ? { duration: 0.01 }
    : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <header
      data-scrolled={scrolled ? "true" : "false"}
      className={cn(
        "sticky top-0 z-40 border-b backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-200 ease-out",
        scrolled
          ? "border-edge-strong bg-surface/95 shadow-sm"
          : "border-edge bg-canvas/95",
      )}
    >
      {/* Subtle independent-platform disclosure strip */}
      <div className="border-b border-edge bg-surface-secondary px-4 py-1 text-center text-[11px] leading-snug text-ink-muted">
        <span className="font-medium text-ink">Claude Atlas</span>
        <span className="mx-1.5 text-ink-subtle" aria-hidden="true">
          ·
        </span>
        <span>Independent educational ecosystem — not an official Anthropic product</span>
      </div>

      <div
        className={cn(
          "relative mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 transition-[height] duration-200 ease-out sm:px-6 lg:px-8",
          scrolled ? "h-12" : "h-14",
        )}
      >
        {/* Left: Minimalist Brand Identity */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg py-1 transition-opacity duration-150 hover:opacity-90 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:outline-2"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-accent-border bg-accent-soft font-editorial text-sm font-bold text-accent-text"
          >
            C
          </span>
          <span className="font-editorial text-lg font-semibold tracking-tight text-ink whitespace-nowrap">
            Claude Atlas
          </span>
        </Link>

        {/* Center: 4 Directly Navigable Primary Destinations w/ Animated Active Indicator */}
        <LayoutGroup id="primary-navbar">
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {PRIMARY_NAV_ITEMS.map((item) => {
              const active = isPrimaryDestinationActive(pathname, item);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative inline-flex h-9 items-center whitespace-nowrap rounded-lg px-3.5 text-sm font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:outline-2",
                    active
                      ? "text-ink"
                      : "text-ink-muted hover:bg-surface-hover hover:text-ink",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="navbar-active-bg"
                      transition={navIndicatorTransition}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg border border-edge bg-surface-secondary"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="navbar-active-indicator"
                      data-testid="navbar-active-indicator"
                      transition={navIndicatorTransition}
                      aria-hidden="true"
                      className="absolute inset-x-3.5 -bottom-px z-10 h-0.5 rounded-full bg-accent"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </LayoutGroup>

        {/* Right: Expandable Global Search, Theme, Submit, Auth & Mobile Drawer Toggle */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div ref={searchContainerRef} className="flex items-center">
            <AnimatePresence initial={false}>
              {!searchOpen ? (
                <button
                  ref={searchTriggerRef}
                  type="button"
                  aria-expanded={false}
                  aria-controls="navbar-search-panel"
                  aria-label="Search Claude Atlas"
                  onClick={openSearch}
                  className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border border-edge bg-surface px-2.5 text-xs font-medium text-ink-muted transition-[background-color,border-color,color,transform] duration-150 ease-out hover:border-edge-strong hover:bg-surface-hover hover:text-ink active:scale-[0.98] motion-reduce:active:scale-100 lg:px-3 cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden lg:inline">Search</span>
                  <kbd className="hidden rounded border border-edge bg-surface-secondary px-1.5 py-0.5 font-mono-code text-[10px] text-ink-subtle xl:inline-block">
                    Ctrl K
                  </kbd>
                </button>
              ) : (
                <motion.form
                  key="search-form"
                  id="navbar-search-panel"
                  role="search"
                  aria-label="Navbar global search"
                  onSubmit={handleSearchSubmit}
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, width: 120 }}
                  animate={prefersReduced ? { opacity: 1 } : { opacity: 1, width: "auto" }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, width: 120 }}
                  transition={searchExpandTransition}
                  className="absolute inset-x-0 top-full z-50 flex items-center gap-2 border-b border-edge-strong bg-surface px-4 py-2.5 shadow-md lg:static lg:inset-auto lg:w-52 lg:border-b-0 lg:bg-transparent lg:p-0 lg:shadow-none xl:w-64"
                >
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-accent-text"
                      aria-hidden="true"
                    />
                    <input
                      ref={searchInputRef}
                      id="navbar-search-input"
                      type="search"
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search Claude Atlas..."
                      aria-label="Search Claude Atlas resources"
                      className="h-9 w-full rounded-lg border border-edge-strong bg-surface-secondary pr-8 pl-8 text-xs text-ink placeholder:text-ink-subtle transition-colors duration-150 focus:border-accent focus:outline-none"
                    />
                    {searchQuery.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          searchInputRef.current?.focus();
                        }}
                        aria-label="Clear search text"
                        className="absolute top-1/2 right-1.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-ink-muted hover:bg-surface-hover hover:text-ink cursor-pointer"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="inline-flex h-9 shrink-0 items-center rounded-lg bg-accent px-3 text-xs font-medium text-on-accent transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.98] motion-reduce:active:scale-100 lg:hidden cursor-pointer"
                  >
                    Go
                  </button>

                  <button
                    type="button"
                    onClick={() => closeSearch(true)}
                    aria-label="Close search"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-edge bg-surface text-ink-muted transition-[background-color,border-color,color,transform] duration-150 hover:border-edge-strong hover:bg-surface-hover hover:text-ink active:scale-[0.96] motion-reduce:active:scale-100 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          <div className="hidden sm:inline-flex">
            <ThemeSelector variant="compact" />
          </div>

          <Link
            href="/marketplace/submit"
            className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-edge bg-surface px-3 text-xs font-medium text-ink-muted transition-[background-color,border-color,color,transform] duration-150 ease-out hover:border-edge-strong hover:bg-surface-hover hover:text-ink active:scale-[0.98] motion-reduce:active:scale-100 xl:inline-flex"
          >
            <PlusCircle className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
            Submit
          </Link>

          {user ? (
            <div className="hidden items-center gap-1.5 md:flex">
              <Link
                href="/dashboard"
                aria-label="Dashboard"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-edge bg-surface px-3 text-xs font-medium text-ink transition-[background-color,border-color,transform] duration-150 ease-out hover:border-edge-strong hover:bg-surface-hover active:scale-[0.98] motion-reduce:active:scale-100"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                <span className="hidden lg:inline">Dashboard</span>
              </Link>
              {isAdminOrMod && (
                <Link
                  href="/admin"
                  aria-label="Admin console"
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-accent-border bg-accent-soft px-2.5 text-xs font-medium text-accent-text transition-[background-color,transform] duration-150 ease-out hover:bg-accent/20 active:scale-[0.98] motion-reduce:active:scale-100"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden lg:inline">Admin</span>
                </Link>
              )}
              <form action={signOutAction}>
                <button
                  type="submit"
                  aria-label="Sign out"
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium text-ink-muted transition-[background-color,color,transform] duration-150 ease-out hover:bg-surface-hover hover:text-ink active:scale-[0.98] motion-reduce:active:scale-100 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            </div>
          ) : (
            <Link
              href="/auth/signin"
              className="hidden h-9 items-center whitespace-nowrap rounded-lg bg-accent px-3.5 text-xs font-medium text-on-accent transition-[background-color,transform] duration-150 ease-out hover:bg-accent-hover active:scale-[0.98] motion-reduce:active:scale-100 md:inline-flex"
            >
              Sign in
            </Link>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => {
              if (searchOpen) closeSearch(false);
              setMobileOpen((prev) => !prev);
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-edge bg-surface text-ink transition-[background-color,border-color,transform] duration-150 ease-out hover:border-edge-strong hover:bg-surface-hover active:scale-95 motion-reduce:active:scale-100 md:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <NavigationDrawer
        open={mobileOpen}
        pathname={pathname}
        user={user}
        isAdminOrMod={isAdminOrMod}
        onClose={() => setMobileOpen(false)}
        onOpenSearch={openSearch}
        signOutAction={signOutAction}
      />
    </header>
  );
}

export const SiteNavbar = SiteHeaderClient;
