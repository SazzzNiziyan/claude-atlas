import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Editorial Policy — Claude Atlas",
  description:
    "How Claude Atlas separates original technical reporting, sourced summaries, AI-assisted drafts, and human editorial approval.",
  path: "/editorial-policy",
});

export default function EditorialPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Editorial Policy" }]} />
      <Badge tone="terracotta">Editorial Standards</Badge>
      <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">Editorial Policy</h1>
      <div className="mt-6 space-y-5">
        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            Human Review Before Publication
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Automated RSS or discovery pipelines may extract metadata and generate draft summaries,
            but no AI-generated news article or resource listing is published automatically. Every
            substantive item enters a human review queue first.
          </p>
        </Card>
        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            Source Attribution &amp; Copyright Respect
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Claude Atlas never reproduces full copyrighted articles or courses. We publish original
            explanations, concise factual summaries, and explicit links to original official
            announcements and documentation.
          </p>
        </Card>
      </div>
    </div>
  );
}
