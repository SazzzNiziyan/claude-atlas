"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import type { CatalogTool } from "@/lib/catalog";
import { safeExternalHref } from "@/lib/resource-links";
import { cn } from "@/lib/utils";

const TYPE_FILTERS = [
  { id: "all", label: "All" },
  { id: "skill", label: "Skills" },
  { id: "mcp", label: "MCP Servers" },
  { id: "plugin", label: "Plugins" },
  { id: "connector", label: "Connectors" },
  { id: "agent", label: "Agents" },
  { id: "other", label: "Tools & SDKs" },
] as const;

export function MarketlyRecentlyAdded({ tools }: { tools: CatalogTool[] }) {
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    if (activeFilter === "all") return tools.slice(0, 6);
    if (activeFilter === "other") {
      return tools
        .filter((t) => !["skill", "mcp", "plugin", "connector", "agent"].includes(t.toolType))
        .slice(0, 6);
    }
    return tools.filter((t) => t.toolType === activeFilter).slice(0, 6);
  }, [activeFilter, tools]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-ink">Recently Added</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Latest verified resources ingested across official registries and community directories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter recently added resources">
          {TYPE_FILTERS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === tab.id}
              onClick={() => setActiveFilter(tab.id)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                activeFilter === tab.id
                  ? "bg-terracotta text-accent-on-solid"
                  : "border border-edge bg-surface text-ink-muted hover:border-edge-strong hover:text-ink",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-5 rounded-xl border border-edge bg-surface p-6 text-center text-xs text-ink-muted">
          No recently added items match this filter yet.{" "}
          <Link href="/discover" className="font-semibold text-accent-text hover:underline">
            Browse full directory
          </Link>
          .
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => {
            const publisher = tool.isOfficial ? "Anthropic" : tool.sourceName ?? "Community";
            const ext = safeExternalHref(tool.websiteUrl ?? tool.repoUrl ?? tool.docsUrl);
            return (
              <div
                key={tool.slug}
                className="flex flex-col justify-between rounded-xl border border-edge bg-surface p-4 transition-colors hover:border-edge-strong"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/discover/${tool.slug}`}
                        className="block truncate text-sm font-semibold text-ink hover:text-accent-text"
                      >
                        {tool.name}
                      </Link>
                      <p className="truncate text-[11px] text-ink-subtle">{publisher}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Badge tone="neutral">{tool.toolType.toUpperCase()}</Badge>
                      {tool.verificationStatus === "verified" && (
                        <ShieldCheck className="h-3.5 w-3.5 text-verified-text" aria-label="Verified" />
                      )}
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {tool.tagline}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-edge pt-2.5 text-xs">
                  <Link
                    href={`/discover/${tool.slug}`}
                    className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline"
                  >
                    View details <ArrowRight className="h-3 w-3" />
                  </Link>
                  {ext && (
                    <a
                      href={ext}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="text-ink-subtle hover:text-ink"
                      aria-label={`External source for ${tool.name}`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
