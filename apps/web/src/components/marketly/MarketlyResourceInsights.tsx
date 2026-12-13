import Link from "next/link";
import { Gauge, Info, ShieldAlert } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import type { CatalogTool } from "@/lib/catalog";
import { classifyTool } from "@/lib/marketly/classify";
import { deriveMetrics, formatCompactNumber } from "@/lib/marketly/metrics";
import { buildMarketlyHref } from "@/lib/marketly/params";
import { computeAtlasScore } from "@/lib/marketly/ranking";
import { getCategoryInfo, MARKETLY_SECTIONS, findGroupForCategory } from "@/lib/marketly/taxonomy";
import { getTrustInfo } from "@/lib/marketly/trust";

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function Code({ children }: { children: string }) {
  return (
    <code className="rounded border border-edge bg-code px-1 py-0.5 font-mono-code text-[11px] text-code-ink">{children}</code>
  );
}

/**
 * Type-specific usage guidance. Only states general, documented mechanics of each
 * resource type and points to the upstream source for anything resource-specific.
 */
function UsageGuidance({ tool }: { tool: CatalogTool }) {
  switch (tool.toolType) {
    case "skill":
      return (
        <div className="space-y-2">
          <p>
            Agent Skills are folders containing a <Code>SKILL.md</Code> file. Claude Code loads personal skills from{" "}
            <Code>~/.claude/skills/&lt;skill-name&gt;/</Code> and project skills from <Code>.claude/skills/</Code>; Claude
            uses a skill when its description matches the task.
          </p>
          <p>
            {tool.installCommand
              ? "The source provides the install command shown in the setup panel."
              : "No install command was provided by the source; copy the skill folder from the original repository."}{" "}
            Read the skill and any bundled scripts before use — skills can instruct Claude to run commands.
          </p>
        </div>
      );
    case "mcp":
      return (
        <div className="space-y-2">
          <p>
            Register an MCP server with Claude Code using <Code>claude mcp add &lt;name&gt; -- &lt;command&gt;</Code> for
            local (stdio) servers, or <Code>claude mcp add --transport http &lt;name&gt; &lt;url&gt;</Code> for remote
            servers. Use the exact command, environment variables and credentials documented by the upstream project.
          </p>
          <p>
            The server&apos;s tool list is not synced into Claude Atlas yet — check the original repository or
            registry page for available tools and required permissions.
          </p>
        </div>
      );
    case "plugin":
      return (
        <div className="space-y-2">
          <p>
            Claude Code plugins are installed with <Code>/plugin install &lt;plugin&gt;@&lt;marketplace&gt;</Code>.
            {tool.installCommand?.includes("@claude-plugins-official") && (
              <>
                {" "}This plugin comes from the official marketplace; if it is not already available in your Claude Code,
                add it first with <Code>/plugin marketplace add anthropics/claude-plugins-official</Code>.
              </>
            )}
          </p>
          <p>
            Plugins can bundle commands, skills, hooks and MCP servers. Review the plugin&apos;s hooks and{" "}
            <Code>.mcp.json</Code> before enabling it.
          </p>
        </div>
      );
    case "documentation":
    case "course":
      return <p>This is a learning resource. Open the original source to read it; Claude Atlas links to it without copying its content.</p>;
    default:
      return (
        <p>
          Follow the integration or usage instructions published by the upstream project. Claude Atlas lists this
          resource with attribution but has not installed or tested it.
        </p>
      );
  }
}

export function MarketlyResourceInsights({ tool }: { tool: CatalogTool }) {
  const { section: sectionId, matches } = classifyTool(tool);
  const section = MARKETLY_SECTIONS[sectionId];
  const metrics = deriveMetrics(tool);
  const ranking = computeAtlasScore(tool);
  const trust = getTrustInfo(tool);
  const added = formatDate(tool.addedAt);
  const synced = formatDate(tool.verifiedAt);

  return (
    <Card className="space-y-5 p-5 text-sm text-ink-muted">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={trust.tone}>{trust.label}</Badge>
        <span className="text-xs">{trust.explanation}</span>
      </div>

      <section aria-labelledby="mk-categories">
        <h2 id="mk-categories" className="font-editorial text-lg font-semibold text-ink">
          Marketly categories
        </h2>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link href={`/marketly/${sectionId}`} className="rounded-full border border-edge px-2.5 py-0.5 text-xs text-accent-text hover:border-terracotta">
            {section.label}
          </Link>
          {matches.map((m) => {
            const info = getCategoryInfo(section, m.slug);
            const group = findGroupForCategory(section, m.slug);
            if (!info || !group) return null;
            return (
              <Link
                key={m.slug}
                href={buildMarketlyHref({ section: sectionId, group: group.slug, category: m.slug })}
                className="rounded-full border border-edge px-2.5 py-0.5 text-xs text-ink-muted hover:border-terracotta hover:text-ink"
              >
                {group.label} / {info.label}
              </Link>
            );
          })}
        </div>
        {section.classification === "keywords" && (
          <p className="mt-2 text-[11px] text-ink-subtle">Assigned automatically from keyword rules, not by editorial review.</p>
        )}
      </section>

      <section aria-labelledby="mk-metrics">
        <h2 id="mk-metrics" className="font-editorial text-lg font-semibold text-ink">
          Metrics &amp; provenance
        </h2>
        <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2">
          <div className="flex justify-between gap-2">
            <dt>GitHub stars</dt>
            <dd className="font-medium text-ink">{metrics.githubStars !== null ? formatCompactNumber(metrics.githubStars) : "Not available"}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Installs / usage</dt>
            <dd className="font-medium text-ink">
              {metrics.installs !== null ? `${formatCompactNumber(metrics.installs)} ${metrics.installsLabel}` : "Not available"}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Added to Claude Atlas</dt>
            <dd className="font-medium text-ink">{added ?? "Unknown"}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Last synced from source</dt>
            <dd className="font-medium text-ink">{synced ?? "Unknown"}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Upstream last updated</dt>
            <dd className="font-medium text-ink">Not synced yet</dd>
          </div>
        </dl>
        {metrics.provenance && (
          <p className="mt-2 flex items-start gap-1.5 text-[11px] text-ink-subtle">
            <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            {metrics.provenance}
            {synced ? `, captured ${synced}` : ""}.
          </p>
        )}
      </section>

      <section aria-labelledby="mk-usage">
        <h2 id="mk-usage" className="font-editorial text-lg font-semibold text-ink">
          How to use it
        </h2>
        <div className="mt-2 text-xs leading-relaxed">
          <UsageGuidance tool={tool} />
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-[11px] text-warning">
          <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          Claude Atlas has not installed, run or tested this resource. Review commands before running them.
        </p>
      </section>

      <section aria-labelledby="mk-score">
        <h2 id="mk-score" className="font-editorial flex items-center gap-2 text-lg font-semibold text-ink">
          <Gauge className="h-4 w-4 text-accent-text" aria-hidden="true" />
          Atlas Score: <span className="font-mono-code">{ranking.score}</span>
          <span className="text-xs font-normal text-ink-subtle">/ 100</span>
        </h2>
        <p className="mt-1 text-[11px] text-ink-subtle">
          Computed by Claude Atlas from listed metadata. Not an external rating, security audit or test result. No
          sponsored placements affect it.
        </p>
        <details className="mt-2">
          <summary className="cursor-pointer text-xs font-medium text-accent-text">Show score breakdown</summary>
          <table className="mt-2 w-full text-left text-[11px]">
            <thead>
              <tr className="text-ink-subtle">
                <th className="py-1 font-medium">Signal</th>
                <th className="py-1 text-right font-medium">Weight</th>
                <th className="py-1 text-right font-medium">Points</th>
              </tr>
            </thead>
            <tbody>
              {ranking.breakdown.map((b) => (
                <tr key={b.key} className="border-t border-edge align-top" title={b.description}>
                  <td className="py-1 pr-2">
                    {b.label}
                    {!b.available && <span className="text-ink-subtle"> — no data</span>}
                  </td>
                  <td className="py-1 text-right font-mono-code">{b.weight}</td>
                  <td className="py-1 text-right font-mono-code text-ink">{b.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Link href="/methodology#ranking" className="mt-2 inline-block text-[11px] text-accent-text hover:underline">
            How the Atlas Score works
          </Link>
        </details>
      </section>
    </Card>
  );
}
