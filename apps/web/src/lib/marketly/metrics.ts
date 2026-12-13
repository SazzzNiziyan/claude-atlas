/**
 * Honest, provenance-labelled resource metrics.
 *
 * `tools.popularity_score` historically mixes different upstream numbers depending
 * on the source connector (services/genai/app/sources/connectors.py):
 *   - GitHub org harvests and ClaudeMarket.ai -> GitHub stargazer count
 *   - Smithery MCP Registry                    -> Smithery `useCount`
 *   - every other source                       -> 0 (no metric collected)
 * This module splits it back into explicitly labelled metrics so the UI never
 * presents one kind of number as another, and never shows a metric that was
 * not collected.
 */
import type { CatalogTool } from "@/lib/catalog";

export interface ResourceMetrics {
  githubStars: number | null;
  /** Usage/installs as reported by an upstream registry. */
  installs: number | null;
  installsLabel: string | null;
  /** Human-readable provenance, e.g. "GitHub stars reported by ClaudeMarket.ai". */
  provenance: string | null;
  /** Date the metric was captured (last sync with the source). */
  capturedAt: string | null;
}

const STAR_SOURCES: Array<{ match: (name: string) => boolean; provenance: string }> = [
  { match: (n) => n.startsWith("GitHub Org:"), provenance: "GitHub stars from the GitHub REST API" },
  { match: (n) => n === "ClaudeMarket.ai", provenance: "GitHub stars as reported by ClaudeMarket.ai" },
];

const INSTALL_SOURCES: Array<{ match: (name: string) => boolean; label: string; provenance: string }> = [
  {
    match: (n) => n === "Smithery MCP Registry",
    label: "Smithery uses",
    provenance: "Usage count reported by the Smithery MCP Registry",
  },
];

export function deriveMetrics(
  tool: Pick<CatalogTool, "sourceName" | "popularityScore" | "verifiedAt"> &
    Partial<Pick<CatalogTool, "githubStars" | "installCount" | "installCountSource">>,
): ResourceMetrics {
  // Explicit, source-attributed columns written by the catalogue sync take precedence.
  const stars = tool.githubStars ?? null;
  const installs = tool.installCount ?? null;
  if (stars !== null || installs !== null) {
    const parts = [
      stars !== null ? "GitHub stars of the source repository (GitHub API)" : null,
      installs !== null ? `${tool.installCountSource ?? "Installs"} as reported by the listing source` : null,
    ].filter(Boolean);
    return {
      githubStars: stars,
      installs,
      installsLabel: installs !== null ? (tool.installCountSource ?? "installs") : null,
      provenance: parts.join("; "),
      capturedAt: tool.verifiedAt,
    };
  }
  const name = tool.sourceName ?? "";
  const value = tool.popularityScore > 0 ? tool.popularityScore : null;
  const empty: ResourceMetrics = {
    githubStars: null,
    installs: null,
    installsLabel: null,
    provenance: null,
    capturedAt: null,
  };
  if (value === null) return empty;

  const star = STAR_SOURCES.find((s) => s.match(name));
  if (star) return { ...empty, githubStars: value, provenance: star.provenance, capturedAt: tool.verifiedAt };

  const inst = INSTALL_SOURCES.find((s) => s.match(name));
  if (inst) {
    return {
      ...empty,
      installs: value,
      installsLabel: inst.label,
      provenance: inst.provenance,
      capturedAt: tool.verifiedAt,
    };
  }
  // A non-zero score from an unknown source has unknown meaning: do not display it.
  return empty;
}

export function formatCompactNumber(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
