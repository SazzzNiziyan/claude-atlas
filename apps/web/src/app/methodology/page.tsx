import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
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
