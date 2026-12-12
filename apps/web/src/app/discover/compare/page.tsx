import Link from "next/link";
import { CheckCircle2, Minus } from "lucide-react";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { listPublishedTools } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const SURFACES = [
  "claude_desktop",
  "claude_code",
  "claude_web",
  "api",
  "mcp_client",
  "n8n",
];

export default async function CompareToolsPage({
  searchParams,
}: {
  searchParams: Promise<{ tools?: string }>;
}) {
  const params = await searchParams;
  const { tools: allTools } = await listPublishedTools();
  const requestedSlugs = (params.tools ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const selected =
    requestedSlugs.length > 0
      ? allTools.filter((t) => requestedSlugs.includes(t.slug)).slice(0, 3)
      : allTools.slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Discover", href: "/discover" },
          { label: "Compare Tools" },
        ]}
      />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-edge pb-6">
        <div>
          <Badge tone="terracotta">Side-by-Side Comparison</Badge>
          <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
            Compare Capabilities &amp; Surface Support
          </h1>
        </div>
        <Link href="/discover" className="text-sm font-medium text-accent-text hover:underline">
          &larr; Back to Discovery
        </Link>
      </div>

      <Card className="mt-6 p-4">
        <p className="text-xs font-medium text-ink-muted">Quick presets:</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {allTools.slice(0, 12).map((t) => {
            const isSelected = selected.some((s) => s.slug === t.slug);
            const nextSlugs = isSelected
              ? selected.filter((s) => s.slug !== t.slug).map((s) => s.slug)
              : [...selected.slice(0, 2).map((s) => s.slug), t.slug];
            return (
              <Link
                key={t.slug}
                href={`/discover/compare?tools=${nextSlugs.join(",")}`}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                  isSelected
                    ? "border-accent-border bg-accent-soft font-medium text-accent-text"
                    : "border-edge bg-elevated text-ink-muted hover:text-ink"
                }`}
              >
                {isSelected ? "✓ " : "+ "}
                {t.name}
              </Link>
            );
          })}
        </div>
      </Card>

      {selected.length === 0 ? (
        <Card className="mt-6 p-8 text-sm text-ink-muted">
          Select up to 3 tools above to compare them side by side.
        </Card>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-edge bg-surface shadow-[var(--shadow-card)]">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-edge bg-elevated">
              <tr>
                <th className="p-4 font-semibold text-ink-muted">Attribute</th>
                {selected.map((t) => (
                  <th key={t.slug} className="p-4">
                    <Link
                      href={`/discover/${t.slug}`}
                      className="font-editorial text-lg font-semibold text-ink hover:text-accent-text"
                    >
                      {t.name}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-edge">
              <tr>
                <td className="p-4 font-medium text-ink-muted">Source Origin</td>
                {selected.map((t) => (
                  <td key={t.slug} className="p-4 text-xs text-ink">
                    {t.isOfficial ? "Official" : "Community"}
                    {t.sourceName ? ` · ${t.sourceName}` : ""}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-ink-muted">Type</td>
                {selected.map((t) => (
                  <td key={t.slug} className="p-4 text-xs font-semibold uppercase text-accent-text">
                    {t.toolType}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-ink-muted">Latest Version</td>
                {selected.map((t) => (
                  <td key={t.slug} className="font-mono-code p-4 text-xs text-ink">
                    {t.latestVersion ?? "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-ink-muted">Pricing</td>
                {selected.map((t) => (
                  <td key={t.slug} className="p-4 capitalize text-ink">
                    {t.pricingModel.replace("_", " ")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-ink-muted">License</td>
                {selected.map((t) => (
                  <td key={t.slug} className="font-mono-code p-4 text-xs text-ink">
                    {t.licenseSpdx ?? "Not specified"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-ink-muted">Community Rating</td>
                {selected.map((t) => (
                  <td key={t.slug} className="p-4 font-medium text-ink">
                    {t.ratingCount > 0
                      ? `${Number(t.averageRating).toFixed(2)} (${t.ratingCount})`
                      : "No reviews yet"}
                  </td>
                ))}
              </tr>
              {SURFACES.map((surface) => (
                <tr key={surface}>
                  <td className="p-4 font-medium capitalize text-ink-muted">
                    {surface.replace("_", " ")}
                  </td>
                  {selected.map((t) => {
                    const match = t.compatibility.find((c) => c.surface === surface);
                    return (
                      <td key={t.slug} className="p-4">
                        {match ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-verified">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {match.status}
                          </span>
                        ) : (
                          <Minus className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
