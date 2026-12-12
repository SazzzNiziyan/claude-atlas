import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Clock,
  FileText,
  Globe,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Webhook,
  Workflow,
  Zap,
} from "lucide-react";
import { auth } from "@/auth";
import { WorkflowVisualizer } from "@/components/interactive/WorkflowVisualizer";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import {
  AUTOMATION_DISCIPLINES,
  enrichStagesWithMarketly,
  type AutomationDiscipline,
} from "@/lib/build-disciplines";
import { listPublishedTools } from "@/lib/catalog";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

const ICON_MAP: Record<string, typeof Workflow> = {
  "n8n-workflows": Workflow,
  "api-automation": Zap,
  webhooks: Webhook,
  "browser-automation": Globe,
  "email-automation": Mail,
  "document-processing": FileText,
  "business-process-automation": RefreshCw,
  "multi-agent-automation": Bot,
  "scheduled-jobs": Clock,
  "data-synchronisation": RefreshCw,
  "human-in-the-loop": UserCheck,
};

export default async function BuildAutomationStudioPage() {
  const [session, { tools }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listPublishedTools({}),
    getRelatedVideosForTopic(["n8n", "automation", "workflow", "webhook", "agent"], { limit: 3 }),
  ]);

  const enrichedDisciplines: Array<AutomationDiscipline & { enrichedStages: ReturnType<typeof enrichStagesWithMarketly> }> =
    AUTOMATION_DISCIPLINES.map((disc) => ({
      ...disc,
      enrichedStages: enrichStagesWithMarketly(disc.stages, tools),
    }));

  const primaryN8n = enrichedDisciplines[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Build", href: "/build" },
          { label: "Automation Studio" },
        ]}
      />

      <div className="border-b border-edge pb-8">
        <Badge tone="terracotta">
          <Workflow className="mr-1 inline h-3 w-3" /> Automation Studio
        </Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink sm:text-5xl">
          Claude Automation &amp; Workflow Engineering
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-muted">
          11 production automation disciplines pairing Claude with n8n, signed webhooks, browser QA,
          document parsing, scheduled jobs, and human-in-the-loop approval gates.
        </p>
        <SectionNav section="build" />
      </div>

      {/* Featured 9-Stage n8n Support Automation Graph */}
      {primaryN8n && (
        <section className="mt-8">
          <WorkflowVisualizer
            title={primaryN8n.useCase}
            subtitle="Complete 9-stage blueprint: Incoming Message -> Webhook -> Validate Request -> Retrieve Context -> Claude Analysis -> Draft Response -> Human Approval -> Send Response -> Log Result."
            stages={primaryN8n.enrichedStages}
          />
        </section>
      )}

      {/* 11 Automation Disciplines Grid */}
      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              11 Automation Disciplines
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Each discipline includes security rules, testing steps, and matched Marketly tools.
            </p>
          </div>
          <Link
            href="/automation"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline"
          >
            Browse Automation Library <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {enrichedDisciplines.map((disc) => {
            const Icon = ICON_MAP[disc.id] ?? Workflow;
            return (
              <Card key={disc.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta">
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge tone="neutral">{disc.enrichedStages.length} stages</Badge>
                  </div>

                  <h3 className="font-editorial mt-4 text-lg font-semibold text-ink">
                    {disc.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-terracotta">{disc.useCase}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{disc.summary}</p>

                  {disc.configExample && (
                    <pre className="mt-3 overflow-x-auto rounded-lg border border-edge bg-surface-muted p-2.5 text-[11px] text-ink">
                      <code>{disc.configExample}</code>
                    </pre>
                  )}

                  <div className="mt-3 rounded-lg border border-edge bg-surface-muted/40 p-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                      <ShieldCheck className="h-3.5 w-3.5 text-terracotta" /> Security &amp; Testing
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                      {disc.securityNote}
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-ink-subtle">
                      Test: {disc.testingStep}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-edge pt-3">
                  <Link
                    href={`/marketly?q=${encodeURIComponent(disc.marketlyQuery)}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline"
                  >
                    More in Marketly <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <div className="mt-12">
        <RelatedVideosSection
          title="Watch Automation & n8n Tutorials"
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>
    </div>
  );
}
