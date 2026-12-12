import Link from "next/link";
import { BookOpen, CheckCircle2, ExternalLink, GitCompareArrows, Terminal } from "lucide-react";
import { TOOL_TYPE_META } from "@/components/catalog/tool-type-meta";
import { Badge } from "@/components/ui/primitives";
import type { CatalogTool } from "@/lib/catalog";

export function ResourceDetailHeader({ tool }: { tool: CatalogTool }) {
  const meta = TOOL_TYPE_META[tool.toolType];
  const TypeIcon = meta.Icon;

  return (
    <header className="mt-4 border-b border-edge pb-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-edge-strong bg-surface-secondary text-accent-text">
            <TypeIcon className="h-6 w-6" aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="terracotta">{meta.label}</Badge>
              <Badge tone={tool.isOfficial ? "verified" : "neutral"}>
                {tool.isOfficial ? "Official Anthropic" : "Community"}
              </Badge>
              {tool.verificationStatus === "verified" && (
                <Badge tone="verified">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Verified Source
                </Badge>
              )}
              <Badge tone="neutral" className="capitalize">
                {tool.difficulty}
              </Badge>
            </div>

            <h1 className="font-editorial mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {tool.name}
            </h1>

            <p className="mt-2 max-w-3xl text-base leading-relaxed text-ink-muted">
              {tool.tagline}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-subtle">
              <span>Category: {tool.categoryName}</span>
              {tool.sourceName && (
                <span>
                  · Source:{" "}
                  <strong className="font-medium text-ink-muted">{tool.sourceName}</strong>
                </span>
              )}
              {tool.originKind && (
                <span className="capitalize">· {tool.originKind.replaceAll("_", " ")}</span>
              )}
              {tool.licenseSpdx && <span>· License: {tool.licenseSpdx}</span>}
              {tool.latestVersion && (
                <span className="font-mono-code text-ink-muted">· v{tool.latestVersion}</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href={`/discover/compare?tools=${tool.slug}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-edge bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:border-edge-strong hover:bg-surface-hover"
          >
            <GitCompareArrows className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
            Compare
          </Link>

          {tool.repoUrl && (
            <a
              href={tool.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-edge bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:border-edge-strong hover:bg-surface-hover"
            >
              <Terminal className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              Repository
              <ExternalLink className="h-3 w-3 text-ink-subtle" aria-hidden="true" />
            </a>
          )}

          {tool.docsUrl && (
            <a
              href={tool.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-edge bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:border-edge-strong hover:bg-surface-hover"
            >
              <BookOpen className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              Docs
              <ExternalLink className="h-3 w-3 text-ink-subtle" aria-hidden="true" />
            </a>
          )}

          <a
            href={tool.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover"
          >
            {tool.toolType === "course" || tool.toolType === "documentation"
              ? "Start Learning"
              : "Open Resource"}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}
