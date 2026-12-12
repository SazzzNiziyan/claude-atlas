import Link from "next/link";
import { CheckCircle2, Minus } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DEC9] pb-6">
        <div>
          <Badge tone="terracotta">Side-by-Side Comparison</Badge>
          <h1 className="font-editorial mt-3 text-4xl font-semibold text-[#1A1918]">
            Compare Capabilities &amp; Surface Support
          </h1>
        </div>
        <Link href="/discover" className="text-sm font-medium text-[#C2593F] hover:underline">
          &larr; Back to Discovery
        </Link>
      </div>

      {/* Quick selector */}
      <Card className="mt-6 p-4">
        <p className="text-xs font-medium text-[#5E5A54]">
          Quick presets:
        </p>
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
                className={`rounded-full border px-3 py-1 text-xs ${
                  isSelected
                    ? "border-[#C2593F] bg-[#F7EAE6] font-medium text-[#9E3D26]"
                    : "border-[#E5DEC9] bg-[#FAF8F4] text-[#5E5A54]"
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
        <Card className="mt-6 p-8 text-sm text-[#5E5A54]">
          Select up to 3 tools above to compare them side by side.
        </Card>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-[#E5DEC9] bg-[#FFFDF9]">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[#E5DEC9] bg-[#F3EFE6]">
              <tr>
                <th className="p-4 font-semibold text-[#5E5A54]">Attribute</th>
                {selected.map((t) => (
                  <th key={t.slug} className="p-4">
                    <Link
                      href={`/discover/${t.slug}`}
                      className="font-editorial text-lg font-semibold text-[#1A1918] hover:text-[#C2593F]"
                    >
                      {t.name}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE7D9]">
              <tr>
                <td className="p-4 font-medium text-[#5E5A54]">Source Origin</td>
                {selected.map((t) => (
                  <td key={t.slug} className="p-4 text-xs">
                    {t.isOfficial ? "Official" : "Community"}
                    {t.sourceName ? ` · ${t.sourceName}` : ""}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#5E5A54]">Type</td>
                {selected.map((t) => (
                  <td key={t.slug} className="p-4 uppercase text-xs font-semibold text-[#C2593F]">
                    {t.toolType}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#5E5A54]">Latest Version</td>
                {selected.map((t) => (
                  <td key={t.slug} className="font-mono-code p-4 text-xs">
                    {t.latestVersion ?? "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#5E5A54]">Pricing</td>
                {selected.map((t) => (
                  <td key={t.slug} className="p-4 capitalize">
                    {t.pricingModel.replace("_", " ")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[#5E5A54]">Average Rating</td>
                {selected.map((t) => (
                  <td key={t.slug} className="p-4 font-medium">
                    {Number(t.averageRating).toFixed(2)} ({t.ratingCount})
                  </td>
                ))}
              </tr>
              {SURFACES.map((surface) => (
                <tr key={surface}>
                  <td className="p-4 font-medium text-[#5E5A54] capitalize">
                    {surface.replace("_", " ")}
                  </td>
                  {selected.map((t) => {
                    const match = t.compatibility.find((c) => c.surface === surface);
                    return (
                      <td key={t.slug} className="p-4">
                        {match ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#265B3F]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {match.status}
                          </span>
                        ) : (
                          <Minus className="h-4 w-4 text-[#B5AEA2]" />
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
