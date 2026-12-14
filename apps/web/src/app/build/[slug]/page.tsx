import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Layers,
  ShieldCheck,
  Terminal,
  Wrench,
} from "lucide-react";
import { auth } from "@/auth";
import { WorkflowVisualizer } from "@/components/interactive/WorkflowVisualizer";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import {
  enrichStagesWithMarketly,
  getBuildDisciplineBySlug,
  matchMarketlyResourcesForStage,
} from "@/lib/build-disciplines";
import { listTopPublishedTools } from "@/lib/catalog";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function BuildDisciplineDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const discipline = getBuildDisciplineBySlug(slug);

  if (!discipline) {
    notFound();
  }

  const [session, { tools }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listTopPublishedTools(),
    getRelatedVideosForTopic(discipline.videoTopics, { limit: 3 }),
  ]);

  const enrichedStages = enrichStagesWithMarketly(discipline.stages, tools);
  const topMatchedTools = matchMarketlyResourcesForStage(
    {
      id: "summary",
      title: discipline.title,
      role: discipline.goalStatement,
      modelRecommendation: "Claude",
      toolsAndSkills: discipline.recommendedSkills,
      promptFocus: "",
      qualityGate: "",
      marketlyQuery: discipline.marketlyQuery,
    },
    tools,
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Build", href: "/build" },
          { label: discipline.title },
        ]}
      />

      <div className="border-b border-edge pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="terracotta">Build Discipline #{discipline.order}</Badge>
          <Badge tone="neutral">{discipline.stages.length} Interactive Stages</Badge>
        </div>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">{discipline.title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-muted">
          {discipline.goalStatement}
        </p>
        <SectionNav section="build" />
      </div>

      {/* Discipline Overview Grid */}
      <section className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-terracotta">
            <Layers className="h-3.5 w-3.5" /> Required Knowledge
          </p>
          <ul className="mt-3 space-y-1.5 text-xs text-ink-muted">
            {discipline.requiredKnowledge.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-terracotta">
            <Wrench className="h-3.5 w-3.5" /> Key Skills &amp; Patterns
          </p>
          <ul className="mt-3 space-y-1.5 text-xs text-ink-muted">
            {discipline.recommendedSkills.map((skill) => (
              <li key={skill} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta" />
                <span>{skill}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-terracotta">
            <Terminal className="h-3.5 w-3.5" /> Setup &amp; Install
          </p>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-surface-muted p-2.5 text-[11px] text-ink">
            <code>{discipline.installSummary}</code>
          </pre>
        </Card>

        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-terracotta">
            <ShieldCheck className="h-3.5 w-3.5" /> Verification Gate
          </p>
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            {discipline.verificationSummary}
          </p>
        </Card>
      </section>

      {/* Interactive Workflow Visualizer */}
      {enrichedStages.length > 0 && (
        <section className="mt-10">
          <WorkflowVisualizer
            title={`${discipline.title} — Interactive Implementation Graph`}
            subtitle="Switch between Visual Graph and Accessible List, track stage completion, and inspect real Marketly tools & verification checklists."
            stages={enrichedStages}
          />
        </section>
      )}

      {/* Real Marketly Tools & Next Steps */}
      <section className="mt-10 grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-ink">
                Recommended Marketly Tools &amp; Integrations
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Matched live from the verified Claude Atlas Marketly catalogue.
              </p>
            </div>
            <Link
              href={`/marketly?q=${encodeURIComponent(discipline.marketlyQuery)}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline"
            >
              More in Marketly <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          {topMatchedTools.length > 0 ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {topMatchedTools.map((res) => (
                <Link
                  key={res.slug}
                  href={`/discover/${res.slug}`}
                  className="rounded-lg border border-edge bg-surface-muted/40 p-3.5 transition hover:border-terracotta"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">{res.name}</span>
                    <Badge tone={res.roleTag === "Required" ? "terracotta" : "neutral"}>
                      {res.roleTag}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] uppercase tracking-wide text-ink-subtle">
                    {res.toolType}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-xs text-ink-muted">
              No direct Marketly matches found for this filter yet.{" "}
              <Link href="/marketly" className="font-semibold text-terracotta hover:underline">
                Browse full Marketly catalogue
              </Link>
              .
            </p>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">What to Learn Next</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Continue from this discipline into related studios or structured courses.
          </p>
          <div className="mt-4 space-y-2.5">
            {discipline.nextSteps.map((step) => (
              <Link
                key={step.href}
                href={step.href}
                className="flex items-center justify-between rounded-lg border border-edge px-3.5 py-2.5 text-sm font-medium text-ink transition hover:border-terracotta hover:text-terracotta"
              >
                <span>{step.label}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            ))}
          </div>
        </Card>
      </section>

      <div className="mt-12">
        <RelatedVideosSection
          title={`Watch ${discipline.title} Tutorials`}
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>
    </div>
  );
}
