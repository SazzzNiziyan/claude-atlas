import Link from "next/link";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "About Claude Atlas — Independent AI Discovery & Learning Platform",
  description:
    "Learn about Claude Atlas, our independent educational mission, editorial transparency, and how we organize verified AI tools, MCP servers, and tutorials.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About Claude Atlas" }]} />
      <Badge tone="terracotta">Independence &amp; Mission</Badge>
      <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">About Claude Atlas</h1>
      <p className="mt-3 text-base leading-relaxed text-ink-muted">
        Claude Atlas is an independent educational ecosystem, verified MCP &amp; tool marketplace,
        and GenAI engineering hub. <strong>Claude Atlas is not an official Anthropic product</strong>{" "}
        and is not affiliated with or endorsed by Anthropic.
      </p>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">What We Provide</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li>• Verified Skills, Plugins, MCP servers, Connectors, and Agents in Marketly.</li>
            <li>• Goal-based learning recommendations, Academy links, and YouTube Learning Hub.</li>
            <li>• Interactive Build studios for Claude Code, Creative Studio, RAG, and Automation.</li>
            <li>• Original engineering analyses and curated industry updates in our Blog.</li>
          </ul>
        </Card>
        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">Governance &amp; Policies</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/editorial-policy" className="font-medium text-accent-text hover:underline">
                Editorial Policy →
              </Link>
            </li>
            <li>
              <Link href="/methodology" className="font-medium text-accent-text hover:underline">
                Sources &amp; Methodology →
              </Link>
            </li>
            <li>
              <Link href="/verification-policy" className="font-medium text-accent-text hover:underline">
                Resource Verification Policy →
              </Link>
            </li>
            <li>
              <Link href="/contact" className="font-medium text-accent-text hover:underline">
                Contact &amp; Corrections →
              </Link>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
