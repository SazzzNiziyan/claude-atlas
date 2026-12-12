import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  GraduationCap,
  Wrench,
} from "lucide-react";
import { auth } from "@/auth";
import { ToolCard } from "@/components/catalog/ToolCard";
import { CreativeDiagram } from "@/components/creative/CreativeDiagram";
import { WorkflowVisualizer } from "@/components/interactive/WorkflowVisualizer";
import { CodeBlock } from "@/components/ui/code-block";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";
import { enrichStagesWithMarketly } from "@/lib/build-disciplines";
import { CREATIVE_CATEGORIES, getCreativeCategoryBySlug } from "@/lib/creative-studio";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function CreativeCategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = getCreativeCategoryBySlug(slug);
  if (!category) {
    notFound();
  }

  const [session, { tools: allTools }, { tutorials }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listPublishedTools({ sort: "popular" }),
    listTutorialsMetadata(),
    getRelatedVideosForTopic(category.videoKeywords, { limit: 3 }),
  ]);

  const enrichedStages = enrichStagesWithMarketly(category.stages, allTools);

  const recommendedSkills = allTools
    .filter((t) => {
      if (t.toolType !== "skill") return false;
      const hay = `${t.slug} ${t.name} ${t.tagline} ${t.tags.join(" ")}`.toLowerCase();
      return category.skillKeywords.some((kw) => hay.includes(kw.toLowerCase()));
    })
    .slice(0, 3);

  const recommendedTools = allTools
    .filter((t) => {
      if (t.toolType === "skill") return false;
      const hay = `${t.slug} ${t.name} ${t.tagline} ${t.categorySlug} ${t.tags.join(" ")}`.toLowerCase();
      return category.toolKeywords.some((kw) => hay.includes(kw.toLowerCase()));
    })
    .slice(0, 6);

  const siblingCategories = CREATIVE_CATEGORIES.filter((c) => c.slug !== category.slug).slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Creative Studio", href: "/creative-studio" },
          { label: category.name },
        ]}
      />

      {/* Category Header */}
      <div className="mt-4 border-b border-edge pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="terracotta">{category.accentLabel}</Badge>
          <Badge tone="neutral">Creative Studio Discipline</Badge>
        </div>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink sm:text-5xl">
          {category.name}
        </h1>
        <p className="mt-3 max-w-3xl text-lg leading-relaxed text-ink-muted">
          {category.tagline}
        </p>
      </div>

      {/* Introduction & Practical Use Cases */}
      <section className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card className="min-w-0 p-6 lg:col-span-2">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            How Claude Accelerates {category.name}
          </h2>
          <p className="mt-3 text-sm leading-7 text-ink-muted">{category.introduction}</p>

          <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            Practical Real-World Use Cases
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            {category.practicalUseCases.map((uc) => (
              <li key={uc} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" aria-hidden="true" />
                <span>{uc}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="min-w-0 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-text">
            <Wrench className="h-4 w-4" aria-hidden="true" />
            Prerequisites &amp; Software
          </div>
          <ul className="mt-3 space-y-2 text-xs text-ink-muted">
            {category.prerequisitesAndSoftware.map((req) => (
              <li key={req} className="rounded-md border border-edge bg-elevated px-3 py-2 text-ink">
                {req}
              </li>
            ))}
          </ul>

          <div className="mt-6 border-t border-edge pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Official References
            </h3>
            <ul className="mt-2 space-y-2 text-xs">
              {category.officialDocs.map((doc) => (
                <li key={doc.url}>
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline"
                  >
                    {doc.label}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </section>

      {/* Visual Architecture & Generated Visual Demonstration */}
      <section className="mt-10">
        <CreativeDiagram category={category} />
      </section>

      {/* Interactive Workflow Stage Explorer */}
      <section className="mt-10">
        <WorkflowVisualizer
          title={`${category.name} Interactive Workflow`}
          subtitle="Click any stage to view the recommended Claude model tier, Skills/tools involved, prompt pattern, and quality check."
          stages={enrichedStages}
        />
      </section>

      {/* Beginner, Intermediate & Advanced Workflows */}
      <section className="mt-10">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Beginner, Intermediate &amp; Advanced Workflows
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {category.workflowTiers.map((tier) => (
            <Card key={tier.level} className="flex min-w-0 flex-col justify-between p-5">
              <div>
                <Badge
                  tone={
                    tier.level === "beginner"
                      ? "verified"
                      : tier.level === "intermediate"
                        ? "terracotta"
                        : "neutral"
                  }
                  className="capitalize"
                >
                  {tier.level}
                </Badge>
                <h3 className="font-editorial mt-3 text-lg font-semibold text-ink">
                  {tier.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">{tier.summary}</p>
              </div>
              <p className="mt-4 border-t border-edge pt-3 text-[11px] text-ink">
                <strong>Deliverable:</strong> {tier.deliverable}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Step-by-Step Implementation Guide */}
      <section className="mt-10">
        <Card className="p-6">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Step-by-Step Implementation Playbook
          </h2>
          <ol className="mt-4 grid gap-4 md:grid-cols-2">
            {category.stepByStepGuide.map((item) => (
              <li
                key={item.step}
                className="rounded-lg border border-edge bg-elevated p-4"
              >
                <p className="text-sm font-semibold text-ink">{item.step}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{item.detail}</p>
              </li>
            ))}
          </ol>
        </Card>
      </section>

      {/* Copy-Ready Example Prompts */}
      <section className="mt-10 space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Copy-Ready Example Prompts
        </h2>
        <div className="grid gap-5">
          {category.examplePrompts.map((ex) => (
            <Card key={ex.title} className="min-w-0 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-editorial text-xl font-semibold text-ink">{ex.title}</h3>
                <Badge tone="neutral" className="capitalize">
                  {ex.level}
                </Badge>
              </div>
              <div className="mt-3">
                <CodeBlock code={ex.prompt} label="Prompt" />
              </div>
              <p className="mt-3 text-xs text-ink-muted">
                <strong className="text-ink">Expected output:</strong> {ex.expectedOutput}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Recommended Skills + Plugins/MCP/Tools */}
      {(recommendedSkills.length > 0 || recommendedTools.length > 0) && (
        <section className="mt-10 space-y-8">
          {recommendedSkills.length > 0 && (
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-ink">
                Recommended Claude Skills ({recommendedSkills.length})
              </h2>
              <div className="mt-4 grid gap-5 md:grid-cols-3">
                {recommendedSkills.map((sk) => (
                  <ToolCard key={sk.slug} tool={sk} />
                ))}
              </div>
            </div>
          )}

          {recommendedTools.length > 0 && (
            <div>
              <div className="flex items-end justify-between gap-2">
                <h2 className="font-editorial text-2xl font-semibold text-ink">
                  Relevant Plugins, MCP Servers &amp; Connectors ({recommendedTools.length})
                </h2>
                <Link
                  href={`/discover?q=${encodeURIComponent(category.toolKeywords[0] ?? category.name)}`}
                  className="text-xs font-medium text-accent-text hover:underline"
                >
                  Explore All Related Tools &rarr;
                </Link>
              </div>
              <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {recommendedTools.map((tool) => (
                  <ToolCard key={tool.slug} tool={tool} />
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Related YouTube Videos */}
      <div className="mt-12">
        <RelatedVideosSection
          title={`Related YouTube Tutorials for ${category.name}`}
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>

      {/* Exercises, Capstone Project & Troubleshooting */}
      <section className="mt-12 grid gap-6 lg:grid-cols-2">
        <Card className="min-w-0 p-6">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Practical Exercises &amp; Capstone Project
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-relaxed text-ink-muted">
            {category.practicalExercises.map((ex) => (
              <li key={ex}>{ex}</li>
            ))}
          </ul>

          <div className="mt-6 rounded-xl border border-accent-border bg-accent-soft p-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent-text">
              <FolderKanban className="h-4 w-4" aria-hidden="true" />
              Capstone Project
            </div>
            <h3 className="font-editorial mt-2 text-lg font-semibold text-ink">
              {category.completeProject.title}
            </h3>
            <p className="mt-1 text-xs text-ink-muted">{category.completeProject.objective}</p>
            <ul className="mt-3 space-y-1 text-xs text-ink">
              {category.completeProject.deliverables.map((d) => (
                <li key={d}>• {d}</li>
              ))}
            </ul>
          </div>
        </Card>

        <Card className="min-w-0 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-text">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            Common Mistakes &amp; Troubleshooting
          </div>
          <div className="mt-4 space-y-4">
            {category.commonMistakes.map((item) => (
              <div key={item.mistake} className="rounded-lg border border-edge bg-elevated p-4">
                <p className="text-xs font-semibold text-ink">Mistake: {item.mistake}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  <strong className="text-verified">Fix:</strong> {item.fix}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-edge pt-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              <GraduationCap className="h-4 w-4 text-accent-text" aria-hidden="true" />
              Related Learning Paths &amp; Guides
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/videos/learning-paths"
                className="rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-accent-text hover:bg-elevated"
              >
                Guided Learning Paths &rarr;
              </Link>
              {tutorials.slice(0, 2).map((tut) => (
                <Link
                  key={tut.slug}
                  href={`/learn/${tut.slug}`}
                  className="rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:text-accent-text"
                >
                  {tut.title}
                </Link>
              ))}
            </div>
          </div>
        </Card>
      </section>

      {/* Sibling Creative Categories */}
      <section className="mt-12 border-t border-edge pt-8">
        <h2 className="font-editorial text-xl font-semibold text-ink">
          Continue Exploring Creative Studio
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {siblingCategories.map((sib) => (
            <Link key={sib.slug} href={`/creative-studio/${sib.slug}`}>
              <Card variant="interactive" className="h-full p-4">
                <p className="font-editorial text-base font-semibold text-ink">{sib.name}</p>
                <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{sib.tagline}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
