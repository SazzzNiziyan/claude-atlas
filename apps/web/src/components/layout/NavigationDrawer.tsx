"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Search,
  ShieldCheck,
} from "lucide-react";
import { DropletStarIcon } from "@/components/assistant/DropletStarIcon";
import { BrandLogo } from "@/components/brand/BrandLogo";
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
  onOpenSearch?: () => void;
  signOutAction: () => Promise<void>;
}

export function NavigationDrawer({
  open,
  pathname,
  user,
  isAdminOrMod,
  onClose,
  onOpenSearch,
  signOutAction,
}: NavigationDrawerProps) {
  const prefersReduced = useReducedMotion();
  const [expandedId, setExpandedId] = useState<string | null>(() => {
    const active = PRIMARY_NAV_ITEMS.find((item) =>
      isPrimaryDestinationActive(pathname, item),
    );
    return active?.id ?? null;
  });

  // Ensure active route's accordion defaults open whenever navigation updates
  useEffect(() => {
    const active = PRIMARY_NAV_ITEMS.find((item) =>
      isPrimaryDestinationActive(pathname, item),
    );
    if (active) {
      setExpandedId(active.id);
    }
  }, [pathname]);

  const drawerTransition = prefersReduced
    ? { duration: 0.01 }
    : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="mobile-nav-drawer"
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, height: 0 }}
          animate={prefersReduced ? { opacity: 1 } : { opacity: 1, height: "auto" }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
          transition={drawerTransition}
          className="overflow-hidden border-t border-edge bg-surface md:hidden"
        >
          <div className="mx-auto max-w-7xl space-y-4 px-4 py-4">
            <div className="flex items-center justify-between border-b border-edge pb-3">
              <Link href="/" onClick={onClose} aria-label="Claude Atlas home" className="inline-flex items-center">
                <BrandLogo size={24} wordmarkClassName="text-base" />
              </Link>
              <span className="text-[11px] font-medium text-ink-subtle">Navigation</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onOpenSearch) {
                    onOpenSearch();
                  }
                }}
                className="flex min-h-10 flex-1 items-center gap-2.5 rounded-lg border border-edge bg-surface-secondary px-3 text-left text-sm text-ink-muted transition-colors duration-150 hover:border-edge-strong hover:text-ink active:scale-[0.99] motion-reduce:active:scale-100 cursor-pointer"
              >
                <Search className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
                <span>Search tools, courses &amp; videos...</span>
              </button>
            </div>

            <Link
              href="/assistant"
              onClick={onClose}
              aria-current={pathname === "/assistant" || pathname.startsWith("/assistant/") ? "page" : undefined}
              className={cn(
                "group flex min-h-10 items-center justify-between gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors duration-150",
                pathname === "/assistant" || pathname.startsWith("/assistant/")
                  ? "border-accent-border bg-accent-soft text-accent-text"
                  : "border-edge bg-surface-secondary text-ink hover:border-edge-strong hover:bg-surface-hover",
              )}
            >
              <span className="flex items-center gap-2">
                <DropletStarIcon size={17} className="text-accent-text" />
                <span>AI Assistant</span>
              </span>
              <span className="text-[11px] font-normal text-ink-muted">RAG &amp; Citations</span>
            </Link>

            <nav aria-label="Primary sections" className="space-y-1.5">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const active = isPrimaryDestinationActive(pathname, item);
                const isExpanded = expandedId === item.id;

                return (
                  <div
                    key={item.id}
                    className={cn(
                      "rounded-lg border transition-colors duration-150",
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
                          "flex min-h-11 flex-1 items-center gap-2 px-3.5 text-sm font-semibold transition-colors duration-150",
                          active ? "text-ink" : "text-ink-muted hover:text-ink",
                        )}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-accent"
                          />
                        )}
                        <span>{item.label}</span>
                      </Link>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-label={`${isExpanded ? "Collapse" : "Expand"} ${item.label} subsections`}
                        onClick={() =>
                          setExpandedId((prev) => (prev === item.id ? null : item.id))
                        }
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center border-l border-edge text-ink-muted transition-colors duration-150 hover:bg-surface-hover hover:text-ink active:scale-95 motion-reduce:active:scale-100 cursor-pointer"
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 transition-transform duration-200 ease-out",
                            isExpanded && "rotate-180",
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          key={`${item.id}-subitems`}
                          initial={
                            prefersReduced
                              ? { opacity: 1 }
                              : { opacity: 0, height: 0 }
                          }
                          animate={
                            prefersReduced
                              ? { opacity: 1 }
                              : { opacity: 1, height: "auto" }
                          }
                          exit={
                            prefersReduced
                              ? { opacity: 0 }
                              : { opacity: 0, height: 0 }
                          }
                          transition={drawerTransition}
                          className="overflow-hidden border-t border-edge"
                        >
                          <div className="grid grid-cols-1 gap-1 px-2.5 py-2">
                            {item.subItems.map((sub) => {
                              const subPath = sub.href.split("?")[0] ?? sub.href;
                              const subActive =
                                pathname === subPath ||
                                (sub.matchPrefixes?.some(
                                  (p) => pathname === p || pathname.startsWith(`${p}/`),
                                ) ??
                                  false);

                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={onClose}
                                  aria-current={subActive ? "page" : undefined}
                                  className={cn(
                                    "flex min-h-9 items-center rounded-md px-2.5 text-xs font-medium transition-colors duration-150",
                                    subActive
                                      ? "bg-surface text-ink"
                                      : "text-ink-muted hover:bg-surface-hover hover:text-ink",
                                  )}
                                >
                                  {sub.label}
                                </Link>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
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
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-edge-strong bg-surface-secondary px-3 text-xs font-medium text-ink transition-colors duration-150 hover:bg-surface-hover active:scale-[0.98] motion-reduce:active:scale-100"
              >
                <PlusCircle className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                Submit Resource
              </Link>

              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={onClose}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-edge bg-surface-secondary px-3 text-xs font-medium text-ink transition-colors duration-150 hover:bg-surface-hover active:scale-[0.98] motion-reduce:active:scale-100"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                    Dashboard
                  </Link>
                  {isAdminOrMod && (
                    <Link
                      href="/admin"
                      onClick={onClose}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-accent-border bg-accent-soft px-3 text-xs font-medium text-accent-text transition-colors duration-150 hover:bg-accent/20"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Admin
                    </Link>
                  )}
                  <form action={signOutAction} className="ml-auto">
                    <button
                      type="submit"
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-edge px-3 text-xs font-medium text-ink-muted transition-colors duration-150 hover:bg-surface-hover hover:text-ink cursor-pointer"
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
                  className="ml-auto inline-flex min-h-10 items-center rounded-lg bg-accent px-4 text-xs font-medium text-on-accent transition-colors duration-150 hover:bg-accent-hover active:scale-[0.98] motion-reduce:active:scale-100"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
