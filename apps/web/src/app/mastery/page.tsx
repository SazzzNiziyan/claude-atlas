import Link from "next/link";
import { TokenCostCalculator } from "@/components/mastery/TokenCostCalculator";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { listTutorialsMetadata } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const MASTERY_TOPICS = [
  {
    title: "Prompt & Context Engineering",
    body: "Structure XML/Markdown boundaries, place deterministic instructions and reference docs in static prefixes, and prevent context rot.",
  },
  {
    title: "Prompt Caching & Token Optimization",
    body: "Keep static prefixes >= 1,024 tokens with ephemeral cache breakpoints, deduplicate overlapping RAG chunks, and cap output tokens.",
  },
  {
    title: "Model Selection & Temperature",
    body: "Route high-volume classification/verification to Haiku; reserve Sonnet for synthesis and architecture. Keep temperature <= 0.2 for grounded RAG.",
  },
  {
    title: "Security, Permissions & Guardrails",
    body: "Enforce SSRF allowlists, RBAC tool permissions, secret redaction, and mandatory human approval in application code — never via prompts alone.",
  },
];

export default async function MasteryPage() {
  const { tutorials } = await listTutorialsMetadata({ module: "mastery" });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Mastery" }]} />

      <div className="border-b border-edge pb-8">
        <Badge tone="terracotta">Mastery &amp; Cost Engineering</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          Prompt Engineering, Context Hygiene, Caching &amp; Security
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          Optimize latency, token budgets, model routing, and deterministic safety boundaries.
        </p>
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {MASTERY_TOPICS.map((item) => (
          <Card key={item.title} className="p-6">
            <h2 className="font-editorial text-xl font-semibold text-ink">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.body}</p>
          </Card>
        ))}
      </div>

      <section className="mt-10">
        <TokenCostCalculator />
      </section>

      <section className="mt-10">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Deep-Dive Mastery Guides
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {tutorials.map((tut) => (
            <Link key={tut.slug} href={`/learn/${tut.slug}`}>
              <Card variant="interactive" className="p-6">
                <h3 className="font-editorial text-xl font-semibold text-ink">
                  {tut.title}
                </h3>
                <p className="mt-2 text-sm text-ink-muted">{tut.summary}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
