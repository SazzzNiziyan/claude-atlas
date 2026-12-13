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
import { ResourceImage } from "@/components/catalog/ResourceImage";
import { safeExternalHref } from "@/lib/resource-links";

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

/** Human-readable facts from the source record (secret values are never stored). */
function sourceFacts(toolType: CatalogTool["toolType"], meta: Record<string, unknown>): Array<[string, string]> {
  const facts: Array<[string, string]> = [];
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
  if (toolType === "mcp") {
    if (str(meta.registry_name)) facts.push(["Registry name", String(meta.registry_name)]);
    if (str(meta.qualified_name)) facts.push(["Smithery name", String(meta.qualified_name)]);
    if (str(meta.version)) facts.push(["Version", String(meta.version)]);
    const remotes = Array.isArray(meta.remotes) ? (meta.remotes as Array<{ type?: string }>) : [];
    const packages = Array.isArray(meta.packages) ? (meta.packages as Array<{ registryType?: string; transport?: string }>) : [];
    const transports = [
      ...remotes.map((r) => `${r.type ?? "remote"} (remote)`),
      ...packages.map((p) => `${p.transport ?? "stdio"} via ${p.registryType ?? "package"}`),
    ];
    if (transports.length) facts.push(["Transports", Array.from(new Set(transports)).join(", ")]);
    const env = Array.isArray(meta.environment_variables)
      ? (meta.environment_variables as Array<{ name?: string; isSecret?: boolean }>)
      : [];
    if (env.length) {
      facts.push(["Environment variables", env.map((e) => `${e.name}${e.isSecret ? " (secret)" : ""}`).join(", ")]);
    }
  }
  if (toolType === "plugin") {
    if (str(meta.marketplace)) facts.push(["Marketplace", String(meta.marketplace)]);
    if (str(meta.marketplace_repo)) facts.push(["Marketplace repository", String(meta.marketplace_repo)]);
    if (str(meta.version)) facts.push(["Version", String(meta.version)]);
    const comps = meta.components && typeof meta.components === "object" ? Object.keys(meta.components as object) : [];
    facts.push(["Declared components", comps.length ? comps.join(", ") : "Not declared in the marketplace manifest"]);
    const also = Array.isArray(meta.also_listed_in) ? meta.also_listed_in.length : 0;
    if (also) facts.push(["Also listed in", `${also} other marketplace${also === 1 ? "" : "s"}`]);
  }
  if (toolType === "skill" && str(meta.repository)) facts.push(["Repository", String(meta.repository)]);
  return facts;
}

export function MarketlyResourceInsights({ tool }: { tool: CatalogTool }) {
  const { section: sectionId, matches } = classifyTool(tool);
  const section = MARKETLY_SECTIONS[sectionId];
  const metrics = deriveMetrics(tool);
  const ranking = computeAtlasScore(tool);
  const trust = getTrustInfo(tool);
  const added = formatDate(tool.addedAt);
  const synced = formatDate(tool.verifiedAt);
  const upstream = formatDate(tool.upstreamUpdatedAt);
  const meta = (tool.sourceMetadata ?? {}) as Record<string, unknown>;
  const facts = sourceFacts(tool.toolType, meta);

  return (
    <Card className="space-y-5 p-5 text-sm text-ink-muted">
      <section aria-labelledby="mk-publisher" className="space-y-3">
        <h2 id="mk-publisher" className="sr-only">Publisher and verification</h2>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-edge bg-surface-secondary">
            <ResourceImage
              sources={[tool.publisherAvatarUrl, tool.imageUrl]}
              alt=""
              fallback={<span className="text-xs font-semibold">{(tool.publisherName ?? tool.name).slice(0, 2).toUpperCase()}</span>}
              className="h-full w-full"
            />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">
              {safeExternalHref(tool.publisherUrl) ? (
                <a href={safeExternalHref(tool.publisherUrl) ?? undefined} target="_blank" rel="noopener noreferrer nofollow" className="hover:text-accent-text">
                  {tool.publisherName ?? tool.sourceName ?? "Unknown publisher"}
                </a>
              ) : (
                (tool.publisherName ?? tool.sourceName ?? "Unknown publisher")
              )}
            </p>
            <Badge tone={trust.tone} className="mt-0.5">{trust.label}</Badge>
          </div>
        </div>
        <p className="text-xs">{trust.explanation}</p>
        {tool.verificationEvidence.length > 0 && (
          <ul className="space-y-1 text-[11px] text-ink-subtle">
            {tool.verificationEvidence.map((e, i) => (
              <li key={`${e.type}-${i}`}>
                <span className="font-mono-code">{e.type}</span>: {e.detail}{" "}
                {safeExternalHref(e.url) && (
                  <a href={safeExternalHref(e.url) ?? undefined} target="_blank" rel="noopener noreferrer nofollow" className="text-accent-text hover:underline">
                    source
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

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
            <dd className="font-medium text-ink">{upstream ?? "Not provided by the source"}</dd>
          </div>
        </dl>
        {facts.length > 0 && (
          <dl className="mt-3 space-y-1 border-t border-edge pt-3 text-xs">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="shrink-0">{k}</dt>
                <dd className="min-w-0 break-words text-right font-medium text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        )}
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
