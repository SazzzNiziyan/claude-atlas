import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlertTriangle, CheckCircle2, Clock, GraduationCap } from "lucide-react";
import { auth } from "@/auth";
import { InteractiveWorkflowStudio } from "@/components/creative/InteractiveWorkflowStudio";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { listPublishedTools } from "@/lib/catalog";
import { getInteractiveWorkflow } from "@/lib/creative-workflows";
import { buildMetadata } from "@/lib/seo";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; workflowSlug: string }>;
}): Promise<Metadata> {
  const { slug, workflowSlug } = await params;
  const wf = getInteractiveWorkflow(slug, workflowSlug);
  if (!wf) {
    return buildMetadata({
      title: "Workflow Not Found — Creative Studio | Claude Atlas",
      description: "Requested creative workflow could not be found.",
      path: `/creative-studio/${slug}/workflows/${workflowSlug}`,
      noIndex: true,
    });
  }
  return buildMetadata({
    title: `${wf.title} (${wf.level}) — ${wf.categoryName} | Claude Atlas`,
    description: wf.description,
    path: `/creative-studio/${wf.categorySlug}/workflows/${wf.slug}`,
  });
}

export default async function CreativeWorkflowDetailPage({
  params,
}: {
  params: Promise<{ slug: string; workflowSlug: string }>;
}) {
  const { slug, workflowSlug } = await params;
  const workflow = getInteractiveWorkflow(slug, workflowSlug);
  if (!workflow) {
    notFound();
  }

  const [session, { tools: allTools }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listPublishedTools({ sort: "popular", limit: 150, withCount: false }),
    getRelatedVideosForTopic(workflow.videoKeywords, { limit: 3 }),
  ]);

  const matchedTools = allTools
    .filter((t) => {
      const hay = `${t.slug} ${t.name} ${t.tagline} ${t.tags.join(" ")}`.toLowerCase();
      return workflow.toolKeywords.some((kw) => hay.includes(kw.toLowerCase()));
    })
    .slice(0, 5);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Creative Studio", href: "/creative-studio" },
          { label: workflow.categoryName, href: `/creative-studio/${workflow.categorySlug}` },
          { label: workflow.title },
        ]}
      />

      {/* Workflow Header */}
      <div className="mt-4 border-b border-edge pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            tone={
              workflow.level === "beginner"
                ? "verified"
                : workflow.level === "intermediate"
                  ? "terracotta"
                  : "neutral"
            }
            className="capitalize"
          >
            {workflow.level}
          </Badge>
          <Badge tone="neutral">{workflow.steps.length} Interactive Steps</Badge>
          <span className="inline-flex items-center gap-1 text-xs text-ink-subtle">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />~{workflow.estimatedMinutes} min
          </span>
        </div>

        <h1 className="font-editorial mt-3 text-3xl font-semibold text-ink sm:text-5xl">
          {workflow.title}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink-muted">
          {workflow.description}
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent-text">
              <GraduationCap className="h-3.5 w-3.5" /> Learning Objectives
            </p>
            <ul className="mt-2 space-y-1 text-xs text-ink-muted">
              {workflow.learningObjectives.map((obj) => (
                <li key={obj} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-text" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent-text">
              Prerequisites &amp; Required Tools
            </p>
            <ul className="mt-2 space-y-1 text-xs text-ink-muted">
              {workflow.prerequisites.map((pre) => (
                <li key={pre}>• {pre}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {/* 3-Column Interactive Workflow Studio */}
      <section className="mt-8">
        <InteractiveWorkflowStudio
          workflow={workflow}
          matchedTools={matchedTools}
          relatedVideos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </section>

      {/* Common Mistakes & Troubleshooting */}
      {workflow.commonMistakes.length > 0 && (
        <section className="mt-10">
          <Card className="p-6">
            <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-ink">
              <AlertTriangle className="h-4 w-4 text-accent-text" />
              Common Mistakes &amp; Troubleshooting
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {workflow.commonMistakes.map((cm) => (
                <div key={cm.mistake} className="rounded-lg border border-edge bg-surface-secondary/40 p-4 text-xs">
                  <p className="font-semibold text-ink">Mistake: {cm.mistake}</p>
                  <p className="mt-1.5 text-ink-muted">Fix: {cm.fix}</p>
                </div>
              ))}
            </div>
          </Card>
        </section>
      )}

      <div className="mt-12">
        <RelatedVideosSection
          title={`Related Tutorials for ${workflow.title}`}
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>
    </div>
  );
}
