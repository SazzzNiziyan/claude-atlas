"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Maximize2, X } from "lucide-react";
import { AssistantWorkspace } from "@/components/assistant/AssistantWorkspace";
import { DropletStarIcon } from "@/components/assistant/DropletStarIcon";

export function FloatingAssistantWidget() {
  const pathname = usePathname() ?? "/";
  const prefersReduced = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [seedQuery, setSeedQuery] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef(false);

  const isDedicatedAssistantPage =
    pathname === "/assistant" || pathname.startsWith("/assistant/");

  const closePanel = useCallback((returnFocus = true) => {
    returnFocusRef.current = returnFocus;
    setOpen(false);
  }, []);

  const openPanel = useCallback((initialQuery = "") => {
    if (initialQuery) setSeedQuery(initialQuery);
    setOpen(true);
  }, []);

  // Listen for global "atlas:open-assistant" events from buttons across pages
  useEffect(() => {
    function onOpenEvent(e: Event) {
      const custom = e as CustomEvent<{ initialQuery?: string }>;
      openPanel(
        typeof custom.detail?.initialQuery === "string"
          ? custom.detail.initialQuery
          : "",
      );
    }
    window.addEventListener("atlas:open-assistant", onOpenEvent);
    return () => window.removeEventListener("atlas:open-assistant", onOpenEvent);
  }, [openPanel]);

  // Close drawer automatically on route change (e.g., clicking a video/tool link inside reply)
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Restore focus to floating button on close
  useEffect(() => {
    if (!open && returnFocusRef.current) {
      returnFocusRef.current = false;
      const id = requestAnimationFrame(() => triggerRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [open]);

  // Keyboard support: Escape closes panel, Ctrl+J / Cmd+J toggles panel
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "j") {
        if (isDedicatedAssistantPage) return;
        e.preventDefault();
        if (open) closePanel(true);
        else openPanel();
        return;
      }
      if (e.key === "Escape" && open) {
        e.preventDefault();
        closePanel(true);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [closePanel, isDedicatedAssistantPage, open, openPanel]);

  // Lock background page scroll cleanly while panel is open
  useEffect(() => {
    if (!open) return;
    const scrollY = window.scrollY;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.documentElement.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";
    return () => {
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overscrollBehavior = prevOverscroll;
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  // Focus first interactive element inside dialog when opened
  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      const firstInput = panelRef.current?.querySelector<HTMLElement>(
        "input, button, [href]",
      );
      firstInput?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  if (isDedicatedAssistantPage) {
    return null;
  }

  const transition = prefersReduced
    ? { duration: 0.01 }
    : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <>
      {/* Persistent Floating AI Assistant Trigger */}
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="floating-assistant-dialog"
        aria-label="Open Claude Atlas AI Assistant"
        onClick={() => openPanel()}
        className="group fixed right-4 bottom-4 z-50 inline-flex h-12 items-center gap-2.5 rounded-full border border-accent-border bg-surface/95 px-4 text-sm font-semibold text-ink shadow-[var(--shadow-elevated)] backdrop-blur-md transition-[transform,border-color,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-accent hover:bg-surface-hover active:scale-[0.98] motion-reduce:hover:translate-y-0 sm:right-6 sm:bottom-6 cursor-pointer"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-on-accent shadow-xs">
          <DropletStarIcon size={17} interactive />
        </span>
        <span className="hidden sm:inline whitespace-nowrap">Ask AI</span>
        <kbd className="hidden rounded border border-edge bg-surface-secondary px-1.5 py-0.5 font-mono-code text-[10px] text-ink-subtle lg:inline-block">
          Ctrl J
        </kbd>
      </button>

      {/* Responsive Slide-Over / Sheet Panel */}
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={transition}
              onClick={() => closePanel(true)}
              aria-hidden="true"
              className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            />

            {/* Drawer Panel */}
            <motion.div
              ref={panelRef}
              id="floating-assistant-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="floating-assistant-title"
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 32 }}
              transition={transition}
              className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-edge bg-canvas shadow-2xl"
            >
              {/* Panel Header */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-edge bg-surface px-4 py-3.5 sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent-border bg-accent-soft text-accent-text">
                    <DropletStarIcon size={18} interactive />
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="floating-assistant-title"
                      className="font-editorial truncate text-lg font-semibold text-ink"
                    >
                      Claude Atlas AI Assistant
                    </h2>
                    <p className="truncate text-[11px] text-ink-muted">
                      LangGraph + Hybrid RAG · Verified Citations
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href="/assistant"
                    onClick={() => closePanel(false)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-edge bg-surface-secondary px-2.5 text-xs font-medium text-ink-muted transition-colors hover:border-edge-strong hover:text-ink"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Full Page</span>
                  </Link>
                  <button
                    type="button"
                    aria-label="Close AI Assistant panel"
                    onClick={() => closePanel(true)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface text-ink-muted transition-colors hover:border-edge-strong hover:text-ink cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Scrollable Assistant Body */}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
                <AssistantWorkspace
                  variant="compact"
                  initialQuery={seedQuery}
                  onNavigate={() => closePanel(false)}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
