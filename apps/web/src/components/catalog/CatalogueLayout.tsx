import Link from "next/link";
import { ArrowUpRight, Boxes, PlayCircle, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/primitives";

export function CatalogueRightRail({
  officialCount,
  communityCount,
}: {
  officialCount: number;
  communityCount: number;
}) {
  return (
    <aside
      aria-label="Ecosystem context and official guides"
      className="hidden w-64 shrink-0 space-y-4 2xl:block"
    >
      <Card className="p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
          <Boxes className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
          Verified Coverage
        </div>
        <dl className="mt-3 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <dt className="text-ink-muted">Official Anthropic</dt>
            <dd className="font-mono-code font-medium text-ink">{officialCount}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-ink-muted">Community &amp; OSS</dt>
            <dd className="font-mono-code font-medium text-ink">{communityCount}</dd>
          </div>
        </dl>
      </Card>

      <Card className="p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
          Core Claude Primitives
        </p>
        <ul className="mt-3 space-y-1.5 text-xs">
          {[
            { label: "Claude Code", href: "/products/claude-code" },
            { label: "Model Context Protocol", href: "/products/mcp" },
            { label: "Agent Skills", href: "/products/agent-skills" },
            { label: "Claude Agent SDK", href: "/products/claude-agent-sdk" },
            { label: "Managed Agents", href: "/products/claude-managed-agents" },
          ].map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="flex items-center justify-between rounded-md px-2 py-1.5 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
              >
                <span>{item.label}</span>
                <ArrowUpRight className="h-3 w-3 text-ink-subtle" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-ink">
          <Sparkles className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
          Ask the RAG Assistant
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
          Compare MCP tools, check permissions, or get cited setup steps from indexed docs.
        </p>
        <div className="mt-3 flex flex-col gap-1.5">
          <Link
            href="/assistant"
            className="inline-flex h-8 items-center justify-center rounded-lg bg-accent px-3 text-xs font-medium text-on-accent hover:bg-accent-hover"
          >
            Open Assistant
          </Link>
          <Link
            href="/videos"
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-edge bg-surface-secondary px-3 text-xs font-medium text-ink-muted hover:border-edge-strong hover:text-ink"
          >
            <PlayCircle className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
            Watch Tutorials
          </Link>
        </div>
      </Card>
    </aside>
  );
}
