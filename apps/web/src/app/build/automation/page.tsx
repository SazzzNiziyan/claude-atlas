import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Layers, ShieldCheck, Wrench, Workflow } from "lucide-react";
import { auth } from "@/auth";
import { OpenAssistantButton } from "@/components/assistant/OpenAssistantButton";
import { AUTOMATION_ICON_MAP } from "@/components/automation/AutomationIcons";
import { WorkflowVisualizer } from "@/components/interactive/WorkflowVisualizer";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { Badge, Card, LoadingSkeleton } from "@/components/ui/primitives";
import { ResourceCardSkeleton, WorkflowGraphSkeleton } from "@/components/ui/skeletons";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import {
  listAutomationBlueprints,
  toWorkflowVisualizerStages,
} from "@/lib/automation-blueprints";
import { enrichStagesWithMarketly } from "@/lib/build-disciplines";
import { listTopPublishedTools } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Automated Studio — Claude Automation Blueprints & Builder | Claude Atlas",
  description:
    "11 practical Claude automation blueprints with interactive visual workflows, required Marketly tools, prerequisites, step-by-step implementation guides, and tailored Claude build prompts.",
  path: "/build/automation",
});

const DIFFICULTY_TONE: Record<"beginner" | "intermediate" | "advanced", "verified" | "terracotta" | "warning"> = {
  beginner: "verified",
  intermediate: "terracotta",
  advanced: "warning",
};

function AutomationStudioSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <LoadingSkeleton className="h-4 w-44" />
      <div className="mt-4 space-y-3 border-b border-edge pb-7">
        <LoadingSkeleton className="h-5 w-32 rounded-full" />
        <LoadingSkeleton className="h-10 w-2/3" />
      </div>
      <div className="mt-8">
        <WorkflowGraphSkeleton />
      </div>
      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <ResourceCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

export default function BuildAutomationStudioPage() {
  return (
    <Suspense fallback={<AutomationStudioSkeleton />}>
      <BuildAutomationStudioContent />
    </Suspense>
  );
}

async function BuildAutomationStudioContent() {
  const [session, { blueprints }, { tools }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listAutomationBlueprints(),
    listTopPublishedTools(),
    getRelatedVideosForTopic(["n8n", "automation", "workflow", "webhook", "agent"], { limit: 3 }),
  ]);

  const primaryN8n = blueprints[0];
  const primaryN8nStages = primaryN8n
    ? enrichStagesWithMarketly(toWorkflowVisualizerStages(primaryN8n), tools)
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Build", href: "/build" },
          { label: "Automated Studio" },
        ]}
        backLink={{ label: "Back to Build Hub", href: "/build" }}
        badge={
          <>
            <Workflow className="mr-1 inline h-3 w-3" aria-hidden="true" />
            Automated Studio · Blueprint &amp; Builder
          </>
        }
        title="Claude Automation Blueprints &amp; Workflow Engineering"
        description="11 end-to-end automation blueprints pairing Claude with n8n, signed webhooks, Playwright QA, document extraction, scheduled workers, and human-in-the-loop approval gates. Open any automation to inspect its workflow, required Marketly tools, prerequisites, step-by-step guide, and tailored Claude build prompt."
        actions={
          <>
            <a
              href="#automation-blueprints"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent hover:bg-accent-hover"
            >
              Explore All 11 Blueprints <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <Link
              href="/automation"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink hover:bg-surface-hover"
            >
              Browse Automation Tools
            </Link>
            <OpenAssistantButton
              label="Ask AI Assistant"
              prefillQuery="Which automation blueprint should I use for webhooks and human-in-the-loop approval?"
            />
          </>
        }
        sectionNav="build"
      />

      {/* Featured 9-Stage n8n Support Automation Graph */}
      {primaryN8n && (
        <section className="mt-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Featured Blueprint Architecture
            </p>
            <Link
              href={`/build/automation/${primaryN8n.slug}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text hover:underline"
            >
              Open Full {primaryN8n.title} Blueprint <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <WorkflowVisualizer
            title={primaryN8n.tagline}
            subtitle="Complete 9-stage blueprint: Incoming Message -> Webhook Ingestion -> Validate Request -> Retrieve Context -> Claude Triage & Branch -> Draft Cited Response -> Human Approval Gate -> Send Approved Response -> Log Audit Result."
            stages={primaryN8nStages}
          />
        </section>
      )}

      {/* 11 Automation Blueprints Grid */}
      <section id="automation-blueprints" className="mt-12 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              11 Automation Blueprints
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Click any automation to open its dedicated detail page with workflow architecture,
              required tools, step-by-step instructions, and a Claude build prompt.
            </p>
          </div>
          <Link
            href="/discover?type=connector"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text hover:underline"
          >
            Browse Connectors in Marketly <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {blueprints.map((bp) => {
            const Icon = AUTOMATION_ICON_MAP[bp.iconKey] ?? Workflow;
            const difficultyLabel =
              bp.difficulty.charAt(0).toUpperCase() + bp.difficulty.slice(1);
            return (
              <Link
                key={bp.slug}
                href={`/build/automation/${bp.slug}`}
                className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Card
                  variant="interactive"
                  className="flex h-full flex-col justify-between p-5 transition-colors group-hover:border-accent-border"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <Badge tone={DIFFICULTY_TONE[bp.difficulty]}>
                          {difficultyLabel}
                        </Badge>
                        <Badge tone="neutral">{bp.category}</Badge>
                      </div>
                    </div>

                    <h3 className="font-editorial mt-4 text-lg font-semibold text-ink transition-colors group-hover:text-accent-text">
                      {bp.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-accent-text">{bp.tagline}</p>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-muted">
                      {bp.shortDescription}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-ink-muted">
                      <span className="inline-flex items-center gap-1 rounded-md border border-edge bg-surface-secondary px-2 py-0.5">
                        <Clock className="h-3 w-3 text-accent-text" aria-hidden="true" />
                        ~{bp.estimatedSetupMinutes} min
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-edge bg-surface-secondary px-2 py-0.5">
                        <Layers className="h-3 w-3 text-accent-text" aria-hidden="true" />
                        {bp.workflowSteps.length} stages
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-edge bg-surface-secondary px-2 py-0.5">
                        <Wrench className="h-3 w-3 text-accent-text" aria-hidden="true" />
                        {bp.requiredTools.length} tools
                      </span>
                    </div>

                    <div className="mt-3 rounded-lg border border-edge bg-surface-secondary/50 p-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                        <ShieldCheck className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                        Key Guardrail
                      </p>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-ink-muted">
                        {bp.prerequisites.securityRule}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-edge pt-3 text-xs font-semibold text-accent-text">
                    <span>Open Blueprint &amp; Builder</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </Card>
              </Link>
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
