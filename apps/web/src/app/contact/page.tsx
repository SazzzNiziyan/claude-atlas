import Link from "next/link";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Contact & Corrections — Claude Atlas",
  description:
    "Report broken links, submit corrections, or propose verified Claude ecosystem resources for inclusion in Claude Atlas.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
      <Badge tone="terracotta">Feedback &amp; Corrections</Badge>
      <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
        Contact &amp; Corrections
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-muted">
        Spot an outdated link, misclassified repository, or missing documentation reference?
        Submit a resource update or flag an item directly for moderator review.
      </p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-editorial text-lg font-semibold text-ink">Submit a Resource</h2>
          <p className="mt-2 text-xs text-ink-muted">
            Signed-in contributors can propose verified Skills, MCP servers, plugins, or workflows.
          </p>
          <Link
            href="/marketplace/submit"
            className="mt-4 inline-block text-xs font-semibold text-accent-text hover:underline"
          >
            Open submission form →
          </Link>
        </Card>
        <Card className="p-6">
          <h2 className="font-editorial text-lg font-semibold text-ink">Source Repository</h2>
          <p className="mt-2 text-xs text-ink-muted">
            Open an issue or pull request on the Claude Atlas repository for technical corrections.
          </p>
          <a
            href="https://github.com/SazzzNiziyan/claude-atlas"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-block text-xs font-semibold text-accent-text hover:underline"
          >
            github.com/SazzzNiziyan/claude-atlas →
          </a>
        </Card>
      </div>
    </div>
  );
}
