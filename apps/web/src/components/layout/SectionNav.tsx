"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BUILD_SUB_ITEMS,
  COMMUNITY_SUB_ITEMS,
  type ContextualNavItem,
  LEARN_SUB_ITEMS,
  MARKETLY_SUB_ITEMS,
} from "@/components/layout/navigation-config";
import { cn } from "@/lib/utils";

const SECTION_MAP: Record<"learn" | "marketly" | "build" | "community", ContextualNavItem[]> = {
  learn: LEARN_SUB_ITEMS,
  marketly: MARKETLY_SUB_ITEMS,
  build: BUILD_SUB_ITEMS,
  community: COMMUNITY_SUB_ITEMS,
};

const SECTION_LABELS: Record<"learn" | "marketly" | "build" | "community", string> = {
  learn: "Learning Hub sections",
  marketly: "Marketly sections",
  build: "Engineering & Build sections",
  community: "Community & Marketplace sections",
};

function isItemActive(
  pathname: string,
  item: ContextualNavItem,
  activeHrefOverride?: string,
): boolean {
  if (activeHrefOverride) {
    return item.href === activeHrefOverride;
  }
  if (item.exact) {
    return pathname === item.href;
  }
  if (item.matchPrefixes && item.matchPrefixes.length > 0) {
    return item.matchPrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );
  }
  const cleanHref = item.href.split("?")[0]?.split("#")[0] ?? item.href;
  return pathname === cleanHref;
}

export function SectionNav({
  section,
  activeHrefOverride,
  className,
}: {
  section: "learn" | "marketly" | "build" | "community";
  activeHrefOverride?: string;
  className?: string;
}) {
  const pathname = usePathname() ?? "/";
  const items = SECTION_MAP[section];

  return (
    <nav
      aria-label={SECTION_LABELS[section]}
      className={cn(
        "mt-5 flex items-center gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      {items.map((item) => {
        const active = isItemActive(pathname, item, activeHrefOverride);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              active
                ? "border-edge-strong bg-surface-secondary text-ink shadow-xs"
                : "border-edge bg-surface text-ink-muted hover:border-edge-strong hover:bg-surface-hover hover:text-ink",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
