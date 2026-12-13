import Link from "next/link";
import { ArrowUpRight, ExternalLink, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import type { CatalogTool } from "@/lib/catalog";
import { safeExternalHref } from "@/lib/resource-links";

export function MarketlyResourceRow({ tool }: { tool: CatalogTool }) {
  const publisher = tool.isOfficial ? "Anthropic" : tool.sourceName ?? "Community";
  const primaryExternal = safeExternalHref(tool.websiteUrl ?? tool.repoUrl ?? tool.docsUrl);
  const platforms = Array.from(
    new Set(
      tool.compatibility
        .filter((c) => c.status !== "unsupported")
        .map((c) => c.surface.replace(/_/g, " "))
        .slice(0, 3),
    ),
  );

  return (
    <div className="group flex min-w-0 flex-col justify-between rounded-xl border border-edge bg-surface p-4 transition-colors hover:border-edge-strong hover:bg-surface-elevated">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-edge bg-surface-secondary font-mono-code text-xs font-semibold text-accent-text">
              {tool.name.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <Link
                href={`/discover/${tool.slug}`}
                className="block truncate text-sm font-semibold text-ink transition-colors group-hover:text-accent-text"
              >
                {tool.name}
              </Link>
              <p className="truncate text-[11px] text-ink-subtle">
                {publisher} · {tool.categoryName}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Badge tone="neutral">{tool.toolType.toUpperCase()}</Badge>
            {tool.verificationStatus === "verified" && (
              <span
                title="Verified source & provenance"
                className="inline-flex items-center text-verified-text"
              >
                <ShieldCheck className="h-4 w-4" aria-label="Verified" />
              </span>
            )}
          </div>
        </div>

        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
          {tool.tagline}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-edge pt-2.5">
        <div className="flex min-w-0 flex-wrap gap-1">
          {platforms.length > 0 ? (
            platforms.map((plat) => (
              <span
                key={plat}
                className="rounded border border-edge bg-surface-secondary px-1.5 py-0.5 text-[10px] capitalize text-ink-subtle"
              >
                {plat}
              </span>
            ))
          ) : (
            <span className="text-[11px] capitalize text-ink-subtle">{tool.difficulty}</span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {primaryExternal && (
            <a
              href={primaryExternal}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label={`External link for ${tool.name}`}
              className="text-ink-subtle transition-colors hover:text-ink"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <Link
            href={`/discover/${tool.slug}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-accent-text hover:underline"
          >
            Inspect <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
