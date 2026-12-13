import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { RANKING_WEIGHTS } from "@/lib/marketly/ranking";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Sources & Methodology — Claude Atlas",
  description:
    "How Claude Atlas discovers, deduplicates, classifies, and indexes official and community Claude ecosystem resources.",
  path: "/methodology",
});

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Sources & Methodology" }]} />
      <Badge tone="terracotta">Data Provenance</Badge>
      <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
        Sources &amp; Methodology
      </h1>
      <div className="mt-6 space-y-5">
        <Card className="p-6" id="ranking">
          <h2 className="font-editorial text-xl font-semibold text-ink">Marketly Ranking: the Atlas Score</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            The default &ldquo;Quality / Featured&rdquo; order uses the Atlas Score (0–100), computed by Claude Atlas
            from listed metadata. It is not an external rating, a security audit or evidence that a resource was
            tested. There are no sponsored placements, and nothing outside the weights below changes the organic
            order. Signals without a data source carry zero weight rather than a guess.
          </p>
          <table className="mt-4 w-full text-left text-xs">
            <thead>
              <tr className="text-ink-subtle">
                <th className="py-1.5 font-medium">Signal</th>
                <th className="py-1.5 text-right font-medium">Weight</th>
                <th className="py-1.5 pl-4 font-medium">How it is measured</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(RANKING_WEIGHTS).map(([key, cfg]) => (
                <tr key={key} className="border-t border-edge align-top">
                  <td className="py-1.5 pr-2 font-medium text-ink">{cfg.label}</td>
                  <td className="py-1.5 text-right font-mono-code">{cfg.weight}</td>
                  <td className="py-1.5 pl-4 text-ink-muted">{cfg.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            Stars and installs are shown only where the source provides them: GitHub stars come from the GitHub API
            or ClaudeMarket.ai, and usage counts from the Smithery registry. &ldquo;Most Installed&rdquo; and
            &ldquo;Recently Updated&rdquo; sorting stay disabled where no reliable data exists. Marketly categories
            for Skills, MCP servers and plugins are assigned automatically from keyword rules on each listing&apos;s
            name, tags and description; listings that match no rule appear under &ldquo;Not yet categorized&rdquo;.
          </p>
        </Card>
        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            Ingestion &amp; Deduplication Pipeline
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Resources are ingested from official registries, GitHub repositories, and approved
            community directories. Canonical URLs and repository identifiers prevent duplicate
            entries while preserving multi-source provenance and distinct website/repository/docs
            links.
          </p>
        </Card>
        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            No Fabricated Metrics
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Claude Atlas never manufactures ratings, download counts, engagement metrics, or
            trending claims. When a metric or website URL is unavailable from verified evidence, it
            is omitted rather than guessed.
          </p>
        </Card>
      </div>
    </div>
  );
}
