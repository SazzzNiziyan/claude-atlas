import Link from "next/link";
import { Boxes, Layers, Plug, Terminal } from "lucide-react";
import {
  MARKETLY_SECTIONS,
  MARKETLY_SECTION_ORDER,
  type MarketlySectionId,
} from "@/lib/marketly/taxonomy";
import { cn } from "@/lib/utils";

const ICONS: Record<MarketlySectionId, typeof Terminal> = {
  skills: Terminal,
  mcp: Plug,
  plugins: Layers,
  others: Boxes,
};

/**
 * Marketly primary submenu: exactly four sections. The active section is passed
 * from the server route, so the state is correct on direct loads and refreshes.
 */
export function MarketlySectionTabs({
  active,
  counts,
  className,
}: {
  active?: MarketlySectionId | null;
  counts?: Partial<Record<MarketlySectionId, number>>;
  className?: string;
}) {
  return (
    <nav aria-label="Marketly sections" className={cn("border-b border-edge", className)}>
      <ul className="-mb-px flex gap-1 overflow-x-auto" role="list">
        {MARKETLY_SECTION_ORDER.map((id) => {
          const section = MARKETLY_SECTIONS[id];
          const Icon = ICONS[id];
          const isActive = active === id;
          const count = counts?.[id];
          return (
            <li key={id} className="shrink-0">
              <Link
                href={`/marketly/${id}`}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "border-terracotta text-ink"
                    : "border-transparent text-ink-muted hover:border-edge-strong hover:text-ink",
                )}
              >
                <Icon
                  className={cn("h-4 w-4", isActive ? "text-accent-text" : "text-ink-subtle")}
                  aria-hidden="true"
                />
                {section.label}
                {typeof count === "number" && (
                  <span className="rounded-md bg-surface-secondary px-1.5 py-0.5 font-mono-code text-[10px] text-ink-subtle">
                    {count.toLocaleString()}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
