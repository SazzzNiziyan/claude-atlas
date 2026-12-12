"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, LayoutDashboard, LogOut, PlusCircle, Search, ShieldCheck } from "lucide-react";
import { ThemeSelector } from "@/components/theme/ThemeProvider";
import {
  isPrimaryDestinationActive,
  PRIMARY_NAV_ITEMS,
} from "@/components/layout/navigation-config";
import { cn } from "@/lib/utils";

interface NavigationDrawerProps {
  open: boolean;
  pathname: string;
  user: { name?: string | null; username?: string | null } | null;
  isAdminOrMod: boolean;
  onClose: () => void;
  signOutAction: () => Promise<void>;
}

export function NavigationDrawer({
  open,
  pathname,
  user,
  isAdminOrMod,
  onClose,
  signOutAction,
}: NavigationDrawerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(() => {
    const active = PRIMARY_NAV_ITEMS.find((item) =>
      isPrimaryDestinationActive(pathname, item),
    );
    return active?.id ?? null;
  });

  if (!open) return null;

  return (
    <div
      id="mobile-nav-drawer"
      aria-label="Mobile navigation"
      className="border-t border-edge bg-surface md:hidden"
    >
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/discover"
            onClick={onClose}
            className="flex min-h-10 flex-1 items-center gap-2.5 rounded-lg border border-edge bg-surface-secondary px-3 text-sm text-ink-muted hover:border-edge-strong hover:text-ink"
          >
            <Search className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
            <span>Search tools, courses &amp; videos...</span>
          </Link>
        </div>

        <nav aria-label="Primary sections" className="space-y-1.5">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = isPrimaryDestinationActive(pathname, item);
            const isExpanded = expandedId === item.id;

            return (
              <div
                key={item.id}
                className={cn(
                  "rounded-lg border transition-colors",
                  active
                    ? "border-edge-strong bg-surface-secondary"
                    : "border-edge bg-canvas/40",
                )}
              >
                <div className="flex items-center justify-between">
                  <Link
                    href={item.href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 flex-1 items-center px-3.5 text-sm font-semibold",
                      active ? "text-ink" : "text-ink-muted hover:text-ink",
                    )}
                  >
                    {item.label}
                  </Link>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-label={`${isExpanded ? "Collapse" : "Expand"} ${item.label} subsections`}
                    onClick={() =>
                      setExpandedId((prev) => (prev === item.id ? null : item.id))
                    }
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center border-l border-edge text-ink-muted hover:bg-surface-hover hover:text-ink cursor-pointer"
                  >
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform duration-150",
                        isExpanded && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {isExpanded && (
                  <div className="grid grid-cols-1 gap-1 border-t border-edge px-2.5 py-2">
                    {item.subItems.map((sub) => (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={onClose}
                        className="flex min-h-9 items-center rounded-md px-2.5 text-xs font-medium text-ink-muted hover:bg-surface-hover hover:text-ink"
                      >
                        {sub.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-edge pt-3">
          <span className="text-xs font-medium text-ink-muted">Appearance</span>
          <ThemeSelector variant="compact" />
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-edge pt-3">
          <Link
            href="/marketplace/submit"
            onClick={onClose}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-edge-strong bg-surface-secondary px-3 text-xs font-medium text-ink hover:bg-surface-hover"
          >
            <PlusCircle className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
            Submit Resource
          </Link>

          {user ? (
            <>
              <Link
                href="/dashboard"
                onClick={onClose}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-edge bg-surface-secondary px-3 text-xs font-medium text-ink hover:bg-surface-hover"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                Dashboard
              </Link>
              {isAdminOrMod && (
                <Link
                  href="/admin"
                  onClick={onClose}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-accent-border bg-accent-soft px-3 text-xs font-medium text-accent-text"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Admin
                </Link>
              )}
              <form action={signOutAction} className="ml-auto">
                <button
                  type="submit"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-edge px-3 text-xs font-medium text-ink-muted hover:bg-surface-hover hover:text-ink cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/auth/signin"
              onClick={onClose}
              className="ml-auto inline-flex min-h-10 items-center rounded-lg bg-accent px-4 text-xs font-medium text-on-accent hover:bg-accent-hover"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
