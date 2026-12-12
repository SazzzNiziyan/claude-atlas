"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-edge bg-canvas/95 backdrop-blur-md transition-colors">
      {/* Subtle independent-platform disclosure strip */}
      <div className="border-b border-edge bg-surface-secondary px-4 py-1 text-center text-[11px] leading-snug text-ink-muted">
        <span className="font-medium text-ink">Claude Atlas</span>
        <span className="mx-1.5 text-ink-subtle" aria-hidden="true">·</span>
        <span>Independent educational ecosystem — not an official Anthropic product</span>
      </div>

      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Minimalist Brand Identity */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg py-1 focus-visible:outline-2"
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

        {/* Center: 4 Directly Navigable Primary Destinations (Single Line) */}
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
                  "relative inline-flex h-9 items-center whitespace-nowrap rounded-lg px-3.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-surface-secondary text-ink border border-edge"
                    : "border border-transparent text-ink-muted hover:bg-surface-hover hover:text-ink",
                )}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3.5 -bottom-px h-0.5 rounded-full bg-accent"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Search, Theme, Account & Mobile Menu */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/discover"
            aria-label="Search Claude Atlas"
            className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border border-edge bg-surface px-2.5 text-xs font-medium text-ink-muted transition-colors hover:border-edge-strong hover:bg-surface-hover hover:text-ink lg:px-3"
          >
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">Search</span>
          </Link>

          <div className="hidden sm:inline-flex">
            <ThemeSelector variant="compact" />
          </div>

          <Link
            href="/marketplace/submit"
            className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-edge bg-surface px-3 text-xs font-medium text-ink-muted transition-colors hover:border-edge-strong hover:bg-surface-hover hover:text-ink xl:inline-flex"
          >
            <PlusCircle className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
            Submit
          </Link>

          {user ? (
            <div className="hidden items-center gap-1.5 md:flex">
              <Link
                href="/dashboard"
                aria-label="Dashboard"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-edge bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-edge-strong hover:bg-surface-hover"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                <span className="hidden lg:inline">Dashboard</span>
              </Link>
              {isAdminOrMod && (
                <Link
                  href="/admin"
                  aria-label="Admin console"
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-accent-border bg-accent-soft px-2.5 text-xs font-medium text-accent-text transition-colors hover:bg-accent/20"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden lg:inline">Admin</span>
                </Link>
              )}
              <form action={signOutAction}>
                <button
                  type="submit"
                  aria-label="Sign out"
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            </div>
          ) : (
            <Link
              href="/auth/signin"
              className="hidden h-9 items-center whitespace-nowrap rounded-lg bg-accent px-3.5 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover md:inline-flex"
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
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-edge bg-surface text-ink transition-colors hover:border-edge-strong hover:bg-surface-hover md:hidden cursor-pointer"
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
        signOutAction={signOutAction}
      />
    </header>
  );
}

export const SiteNavbar = SiteHeaderClient;
