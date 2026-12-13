"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import {
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { DropletStarIcon } from "@/components/assistant/DropletStarIcon";
import { NavigationDrawer } from "@/components/layout/NavigationDrawer";
import {
  isPrimaryDestinationActive,
  PRIMARY_NAV_ITEMS,
} from "@/components/layout/navigation-config";
import { GlobalSearchCommand } from "@/components/search/GlobalSearchCommand";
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
  const prefersReduced = useReducedMotion();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchSeedQuery, setSearchSeedQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);

  const searchTriggerRef = useRef<HTMLButtonElement>(null);
  const shouldReturnFocusRef = useRef(false);

  const closeSearch = useCallback((returnFocus = false) => {
    shouldReturnFocusRef.current = returnFocus;
    setSearchOpen(false);
    setSearchSeedQuery("");
  }, []);

  const openSearch = useCallback((initialQuery = "") => {
    setMobileOpen(false);
    setSearchSeedQuery(initialQuery);
    setSearchOpen(true);
  }, []);

  useEffect(() => {
    function handleOpenSearchEvent(e: Event) {
      const custom = e as CustomEvent<{ initialQuery?: string }>;
      openSearch(typeof custom.detail?.initialQuery === "string" ? custom.detail.initialQuery : "");
    }
    window.addEventListener("atlas:open-search", handleOpenSearchEvent);
    return () => window.removeEventListener("atlas:open-search", handleOpenSearchEvent);
  }, [openSearch]);

  useEffect(() => {
    if (!searchOpen && shouldReturnFocusRef.current) {
      shouldReturnFocusRef.current = false;
      const id = requestAnimationFrame(() => searchTriggerRef.current?.focus());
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

  // Global keyboard shortcuts: Ctrl/Cmd+K for global search, Escape to close drawer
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

      if (e.key === "Escape" && mobileOpen) {
        setMobileOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [closeSearch, mobileOpen, openSearch, searchOpen]);

  const navIndicatorTransition = prefersReduced
    ? { duration: 0.01 }
    : { type: "spring" as const, stiffness: 520, damping: 38, mass: 0.8 };

  return (
    <>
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
            "relative mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 transition-[height] duration-200 ease-out sm:px-6 lg:gap-3 lg:px-8",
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
                      "relative inline-flex h-9 items-center whitespace-nowrap rounded-lg px-2.5 text-sm font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100 lg:px-3.5 focus-visible:outline-2",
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

          {/* Right: Global Search Overlay Trigger, Theme, Submit, Auth & Mobile Drawer Toggle */}
          <div className="flex shrink-0 items-center gap-1 lg:gap-2">
            <button
              ref={searchTriggerRef}
              type="button"
              aria-expanded={searchOpen}
              aria-controls="global-search-dialog"
              aria-label="Search Claude Atlas"
              onClick={() => openSearch()}
              className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border border-edge bg-surface px-2 text-xs font-medium text-ink-muted transition-[background-color,border-color,color,transform] duration-150 ease-out hover:border-edge-strong hover:bg-surface-hover hover:text-ink active:scale-[0.98] motion-reduce:active:scale-100 lg:px-3 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">Search</span>
              <kbd className="hidden rounded border border-edge bg-surface-secondary px-1.5 py-0.5 font-mono-code text-[10px] text-ink-subtle xl:inline-block">
                Ctrl K
              </kbd>
            </button>

            <Link
              href="/assistant"
              aria-label="AI Assistant"
              aria-current={pathname === "/assistant" || pathname.startsWith("/assistant/") ? "page" : undefined}
              className={cn(
                "group hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100 md:inline-flex lg:px-3",
                pathname === "/assistant" || pathname.startsWith("/assistant/")
                  ? "border-accent-border bg-accent-soft text-accent-text"
                  : "border-edge bg-surface text-ink-muted hover:border-edge-strong hover:bg-surface-hover hover:text-ink",
              )}
            >
              <DropletStarIcon size={15} className="text-accent-text" />
              <span className="hidden lg:inline">Assistant</span>
            </Link>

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
          onOpenSearch={() => openSearch()}
          signOutAction={signOutAction}
        />
      </header>

      <GlobalSearchCommand
        open={searchOpen}
        initialQuery={searchSeedQuery}
        onClose={() => closeSearch(true)}
      />
    </>
  );
}

export const SiteNavbar = SiteHeaderClient;
