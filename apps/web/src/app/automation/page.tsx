import Link from "next/link";
import { ArrowRight, Bot, Globe, Webhook, Workflow } from "lucide-react";
import { auth } from "@/auth";
import { ToolCard } from "@/components/catalog/ToolCard";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

const AUTOMATION_PILLARS = [
  {
    title: "n8n Workflows",
    href: "/discover?q=n8n",
    desc: "Event-driven nodes combining Claude structured outputs with CRM, Slack, and Postgres.",
    icon: Workflow,
  },
  {
    title: "Webhooks & Connectors",
    href: "/discover?type=connector",
    desc: "HMAC-verified inbound triggers, idempotency keys, and official SaaS connectors.",
    icon: Webhook,
  },
  {
    title: "Multi-Agent Automation",
    href: "/products/claude-managed-agents",
    desc: "LangGraph checkpointed pipelines with human approval gates before side effects.",
    icon: Bot,
  },
  {
    title: "Browser Automation",
    href: "/discover?q=playwright",
    desc: "Playwright accessibility-tree QA and end-to-end verification in headless CI.",
    icon: Globe,
  },
];

export default async function AutomationPage() {
  const [session, { tools: allTools }, { tutorials }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listPublishedTools({ sort: "popular" }),
    listTutorialsMetadata({ module: "automation" }),
    getRelatedVideosForTopic(["n8n", "automation", "workflow", "tools", "agent"], {
      limit: 3,
    }),
  ]);

  const automationTools = allTools
    .filter((t) => {
      if (t.toolType === "workflow" || t.toolType === "connector" || t.toolType === "agent") {
        return true;
      }
      const hay = `${t.slug} ${t.name} ${t.tagline} ${t.categorySlug} ${t.tags.join(" ")}`.toLowerCase();
      return (
        hay.includes("n8n") ||
        hay.includes("automation") ||
        hay.includes("playwright") ||
        hay.includes("webhook")
      );
    })
    .slice(0, 9);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Automation" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-edge pb-8">
        <div>
          <Badge tone="terracotta">Automation Library</Badge>
          <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
            n8n, Webhooks, Browser QA &amp; Multi-Agent Business Workflows
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Idempotent, recoverable automation blueprints, Connectors, and verified agent tools
            built for operational reliability.
          </p>
        </div>
        <Link
          href="/marketplace/submit"
          className="inline-flex h-10 items-center rounded-lg border border-edge-strong bg-surface px-4 text-xs font-medium text-ink hover:bg-elevated"
        >
          Submit Automation Workflow &rarr;
        </Link>
        <div className="w-full">
          <SectionNav section="build" />
        </div>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {AUTOMATION_PILLARS.map((p) => {
          const Icon = p.icon;
          return (
            <Link key={p.title} href={p.href} className="block h-full">
              <Card variant="interactive" className="flex h-full flex-col justify-between p-5">
                <div>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="font-editorial mt-3 text-lg font-semibold text-ink">
                    {p.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{p.desc}</p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-medium text-accent-text">
                  <span>Filter resources</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Verified Automation Tools, Connectors &amp; Agents ({automationTools.length})
          </h2>
          <Link href="/discover?type=connector" className="text-xs font-medium text-accent-text hover:underline">
            Browse All Connectors &rarr;
          </Link>
        </div>
        {automationTools.length === 0 ? (
          <Card className="mt-4 p-6 text-sm text-ink-muted">
            No matching automation listings indexed right now.
          </Card>
        ) : (
          <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {automationTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        )}
      </section>

      <div className="mt-12">
        <RelatedVideosSection
          title="n8n &amp; Multi-Agent Automation Videos"
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>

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
