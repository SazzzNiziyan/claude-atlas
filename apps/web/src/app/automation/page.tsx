import Link from "next/link";
import { Bot, Globe, Webhook, Workflow } from "lucide-react";
import { ToolCard } from "@/components/catalog/ToolCard";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const AUTOMATION_PILLARS = [
  { title: "n8n Workflows", desc: "Event-driven nodes combining Claude structured outputs with CRM, Slack, and Postgres.", icon: Workflow },
  { title: "Webhooks & API Integrations", desc: "HMAC-verified inbound triggers, idempotency keys, and dead-letter retry queues.", icon: Webhook },
  { title: "Multi-Agent Automation", desc: "LangGraph checkpointed pipelines with human approval gates before side effects.", icon: Bot },
  { title: "Browser Automation", desc: "Playwright accessibility-tree QA and end-to-end verification in headless CI.", icon: Globe },
];

export default async function AutomationPage() {
  const [{ tools }, { tutorials }] = await Promise.all([
    listPublishedTools({ toolType: "workflow" }),
    listTutorialsMetadata({ module: "automation" }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Automation" }]} />

      <div className="border-b border-edge pb-8">
        <Badge tone="terracotta">Automation Library</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          n8n, Webhooks, Browser QA &amp; Multi-Agent Business Workflows
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          Idempotent, recoverable automation blueprints built for real operational reliability.
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {AUTOMATION_PILLARS.map((p) => {
          const Icon = p.icon;
          return (
            <Card key={p.title} className="p-5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="font-editorial mt-3 text-lg font-semibold text-ink">
                {p.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{p.desc}</p>
            </Card>
          );
        })}
      </div>

      <section className="mt-12">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Published Workflow Listings
        </h2>
        <div className="mt-4 grid gap-6 md:grid-cols-3">
          {tools.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Automation Tutorials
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
