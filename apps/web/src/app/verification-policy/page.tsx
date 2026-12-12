import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Resource Verification Policy — Claude Atlas",
  description:
    "Verification criteria for distinguishing official Anthropic resources from community-maintained MCP servers, Skills, and plugins.",
  path: "/verification-policy",
});

export default function VerificationPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Verification Policy" }]} />
      <Badge tone="terracotta">Trust &amp; Safety</Badge>
      <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
        Resource Verification Policy
      </h1>
      <div className="mt-6 space-y-5">
        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            Official vs. Community Origin
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Resources are labeled Official only when hosted on verified vendor domains or official
            organizations (such as anthropics/*). Community-built MCP servers and Skills (such as
            Blender MCP) retain explicit Open Source / Community attribution.
          </p>
        </Card>
        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            Link &amp; Security Checks
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            All external links are validated against SSRF policies, HTTPS requirements, and
            availability checks, with last-verified timestamps recorded alongside provenance.
          </p>
        </Card>
      </div>
    </div>
  );
}
