import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  Workflow,
} from "lucide-react";
import { auth } from "@/auth";
import { AUTOMATION_ICON_MAP } from "@/components/automation/AutomationIcons";
import {
  AutomationWorkflowDiagram,
  HeroWorkflowPreview,
} from "@/components/automation/AutomationWorkflowDiagram";
import { BuildWithClaudeSection } from "@/components/automation/BuildWithClaudeSection";
import { ImplementationGuideSection } from "@/components/automation/ImplementationGuideSection";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { Badge, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import {
  getAutomationBlueprintBySlug,
  listAutomationBlueprints,
  resolveBlueprintToolsWithMarketly,
} from "@/lib/automation-blueprints";
import { listPublishedToolsIncluding, listTutorialsMetadata } from "@/lib/catalog";
import {
  buildBreadcrumbJsonLd,
  buildMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

const DIFFICULTY_TONE: Record<
  "beginner" | "intermediate" | "advanced",
  "verified" | "terracotta" | "warning"
> = {
  beginner: "verified",
  intermediate: "terracotta",
  advanced: "warning",
};

const INTERNAL_SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "workflow", label: "Workflow" },
  { id: "required-tools", label: "Required Tools" },
  { id: "prerequisites", label: "Prerequisites" },
  { id: "implementation-guide", label: "Implementation Guide" },
  { id: "build-with-claude", label: "Build with Claude" },
  { id: "resources", label: "Resources" },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const blueprint = await getAutomationBlueprintBySlug(slug);
  if (!blueprint) {
    return buildMetadata({
      title: "Automation Blueprint Not Found — Claude Atlas",
      description: "The requested automation blueprint could not be found.",
      path: `/build/automation/${slug}`,
      noIndex: true,
    });
  }
  return buildMetadata({
    title: `${blueprint.title} — Automated Studio Blueprint | Claude Atlas`,
    description: blueprint.shortDescription,
    path: `/build/automation/${blueprint.slug}`,
  });
}

export default async function AutomationBlueprintDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const blueprint = await getAutomationBlueprintBySlug(slug);

  if (!blueprint) {
    notFound();
  }

  const [session, { tools }, { tutorials }, { blueprints: allBlueprints }, relatedVideos] =
    await Promise.all([
      auth().catch(() => null),
      listPublishedToolsIncluding(
        blueprint.requiredTools.map((t) => t.marketlySlug ?? "").filter(Boolean),
      ),
      listTutorialsMetadata(),
      listAutomationBlueprints(),
      getRelatedVideosForTopic(blueprint.videoTopics, { limit: 3 }),
    ]);

  const resolvedTools = resolveBlueprintToolsWithMarketly(blueprint, tools);
  const relatedTutorials = tutorials.filter((t) =>
    blueprint.relatedTutorialSlugs.includes(t.slug),
  );
  const relatedBlueprints = allBlueprints.filter((bp) =>
    blueprint.relatedBlueprintSlugs.includes(bp.slug),
  );

  const Icon = AUTOMATION_ICON_MAP[blueprint.iconKey] ?? Workflow;
  const difficultyLabel =
    blueprint.difficulty.charAt(0).toUpperCase() + blueprint.difficulty.slice(1);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Automated Studio", path: "/build/automation" },
    { name: blueprint.title, path: `/build/automation/${blueprint.slug}` },
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      {/* A. Automation Hero Section */}
      <SectionHeroBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Automated Studio", href: "/build/automation" },
          { label: blueprint.title },
        ]}
        backLink={{ label: "Back to Automated Studio", href: "/build/automation" }}
        badge={
          <>
            <Icon className="mr-1 inline h-3 w-3" aria-hidden="true" />
            {blueprint.category}
          </>
        }
        extraBadges={
          <>
            <Badge tone={DIFFICULTY_TONE[blueprint.difficulty]}>
              {difficultyLabel}
            </Badge>
            <Badge tone="neutral">
              <Clock className="h-3 w-3" aria-hidden="true" />
              ~{blueprint.estimatedSetupMinutes} min setup
            </Badge>
            <Badge tone="neutral">
              <Wrench className="h-3 w-3" aria-hidden="true" />
              {blueprint.requiredTools.length} required tools
            </Badge>
            <Badge tone="neutral">
              <Layers className="h-3 w-3" aria-hidden="true" />
              {blueprint.workflowSteps.length} workflow steps
            </Badge>
          </>
        }
        title={blueprint.title}
        description={blueprint.shortDescription}
        actions={
          <>
            <a
              href="#build-with-claude"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Build with Claude
            </a>
            <a
              href="#required-tools"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-hover"
            >
              <Wrench className="h-4 w-4 text-accent-text" aria-hidden="true" />
              View Required Tools ({blueprint.requiredTools.length})
            </a>
            <a
              href="#implementation-guide"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge bg-surface px-4 text-sm font-medium text-ink-muted transition-colors hover:border-edge-strong hover:text-ink"
            >
              Step-by-Step Guide
            </a>
          </>
        }
        belowActions={<HeroWorkflowPreview steps={blueprint.workflowSteps} />}
      />

      {/* Internal Section Jump Navigation */}
      <nav
        aria-label="Automation blueprint sections"
        className="mt-6 flex items-center gap-1.5 overflow-x-auto rounded-xl border border-edge bg-surface p-2 shadow-[var(--shadow-card)] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {INTERNAL_SECTIONS.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {sec.label}
          </a>
        ))}
      </nav>

      {/* B. What This Automation Does */}
      <section id="overview" className="mt-10 scroll-mt-24">
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-7">
            <Badge tone="neutral">What This Automation Does</Badge>
            <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
              Problem, Real-World Scenarios &amp; End Result
            </h2>

            <div className="mt-4 space-y-4 text-sm leading-relaxed text-ink-muted">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
                  Problem It Solves
                </h3>
                <p className="mt-1">{blueprint.whatItDoes.problemSolved}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
                  Why This Architecture Works
                </h3>
                <p className="mt-1">{blueprint.whatItDoes.whyNeeded}</p>
              </div>
              <div className="rounded-xl border border-verified-border bg-verified-soft/40 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-verified">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Final Output &amp; Operational Result
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink">
                  {blueprint.whatItDoes.finalResult}
                </p>
              </div>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-6 lg:col-span-5">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-accent-text">
                Real-World Scenarios
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-ink-muted">
                {blueprint.whatItDoes.realWorldScenarios.map((sc) => (
                  <li key={sc} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    <span>{sc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-edge pt-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink">
                <Users className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                Who Benefits Most
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-ink-muted">
                {blueprint.whatItDoes.whoBenefits.map((who) => (
                  <li key={who} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verified"
                      aria-hidden="true"
                    />
                    <span>{who}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        </div>
      </section>

      {/* C. Automation Workflow */}
      <section id="workflow" className="mt-10 scroll-mt-24">
        <AutomationWorkflowDiagram
          title={blueprint.title}
          steps={blueprint.workflowSteps}
        />
      </section>

      {/* D. Required Tools, Products & Plugins */}
      <section id="required-tools" className="mt-12 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="terracotta">Required Stack</Badge>
            <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
              Required Tools, Products &amp; Plugins ({resolvedTools.length})
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Every service, API, MCP server, plugin, and connector required to implement{" "}
              {blueprint.title}. Inspect individual product listings directly in Marketly.
            </p>
          </div>
          <Link
            href="/marketly"
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text hover:underline"
          >
            Explore Marketly Directory <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {resolvedTools.map((tool) => (
            <Card key={tool.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-edge bg-surface-secondary text-accent-text">
                      <Wrench className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-editorial text-lg font-semibold text-ink">
                        {tool.name}
                      </h3>
                      <p className="font-mono-code text-[11px] uppercase tracking-wider text-ink-subtle">
                        {tool.kind}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone={tool.mandatory ? "terracotta" : "neutral"}>
                      {tool.mandatory ? "Mandatory" : "Optional"}
                    </Badge>
                    <Badge tone="neutral">{tool.pricingLabel}</Badge>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 text-xs leading-relaxed">
                  <div>
                    <p className="font-semibold text-ink">What it does in this automation</p>
                    <p className="mt-0.5 text-ink-muted">{tool.roleInAutomation}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-ink">Why it is required</p>
                    <p className="mt-0.5 text-ink-muted">{tool.whyRequired}</p>
                  </div>
                  <div className="rounded-lg border border-edge bg-surface-secondary/70 p-2.5">
                    <p className="font-semibold text-ink">Configuration Requirements</p>
                    <p className="mt-0.5 text-ink-muted">{tool.configRequirements}</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-edge pt-3">
                <a
                  href={tool.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink hover:underline"
                >
                  Official Docs <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>

                {tool.marketlyHref && (
                  <Link
                    href={tool.marketlyHref}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-accent-border bg-accent-soft px-3 text-xs font-semibold text-accent-text transition-colors hover:bg-accent hover:text-on-accent"
                  >
                    View in Marketly <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* E. Prerequisites */}
      <section id="prerequisites" className="mt-12 scroll-mt-24">
        <div className="mb-4">
          <Badge tone="neutral">Before You Start</Badge>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
            Prerequisites &amp; Security Boundaries
          </h2>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-7">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-accent-text">
              Mandatory Requirements ({blueprint.prerequisites.mandatory.length})
            </h3>
            <div className="mt-3 space-y-2.5">
              {blueprint.prerequisites.mandatory.map((req) => (
                <div
                  key={req.item}
                  className="rounded-lg border border-edge bg-surface-secondary/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">{req.item}</span>
                    <Badge tone="terracotta">{req.category}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{req.detail}</p>
                </div>
              ))}
            </div>
          </Card>

          <div className="space-y-5 lg:col-span-5">
            <Card className="p-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Optional Enhancements ({blueprint.prerequisites.optional.length})
              </h3>
              {blueprint.prerequisites.optional.length === 0 ? (
                <p className="mt-2 text-xs text-ink-muted">
                  No optional dependencies required—everything needed is listed under Mandatory.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {blueprint.prerequisites.optional.map((opt) => (
                    <div
                      key={opt.item}
                      className="rounded-lg border border-edge bg-surface-secondary/40 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">{opt.item}</span>
                        <Badge tone="neutral">{opt.category}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">{opt.detail}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="border-amber-500/40 bg-amber-500/5 p-5">
              <p className="flex items-center gap-2 text-xs font-semibold text-ink">
                <Lock className="h-4 w-4 text-amber-500" aria-hidden="true" />
                Credential &amp; Frontend Secret Policy
              </p>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                {blueprint.prerequisites.securityRule}
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* F. Step-by-Step Implementation Guide */}
      <section id="implementation-guide" className="mt-12 scroll-mt-24">
        <ImplementationGuideSection
          blueprintSlug={blueprint.slug}
          steps={blueprint.implementationSteps}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </section>

      {/* G. Build This Automation with Claude */}
      <section id="build-with-claude" className="mt-12 scroll-mt-24">
        <BuildWithClaudeSection blueprint={blueprint} />
      </section>

      {/* H. Expected Results */}
      <section className="mt-12">
        <Card className="p-6 sm:p-8">
          <Badge tone="verified">Expected Results</Badge>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
            What You Achieve After Completing This Automation
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            {blueprint.expectedResults.finalWorkflowSummary}
          </p>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-edge bg-surface-secondary/60 p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-verified">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Deliverable &amp; Benefits
              </h3>
              <p className="mt-2 text-xs font-medium text-ink">
                {blueprint.expectedResults.expectedOutputArtifact}
              </p>
              <ul className="mt-2.5 space-y-1.5 text-xs text-ink-muted">
                {blueprint.expectedResults.benefits.map((b) => (
                  <li key={b} className="flex items-start gap-1.5">
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verified"
                      aria-hidden="true"
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-edge bg-surface-secondary/60 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-accent-text">
                Possible Extensions
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs text-ink-muted">
                {blueprint.expectedResults.possibleExtensions.map((ext) => (
                  <li key={ext} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    <span>{ext}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-edge bg-surface-secondary/60 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
                Advanced Improvements
              </h3>
              <ul className="mt-2.5 space-y-2 text-xs text-ink-muted">
                {blueprint.expectedResults.advancedImprovements.map((imp) => (
                  <li key={imp} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-subtle" />
                    <span>{imp}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      </section>

      {/* I. Troubleshooting & Resources */}
      <section id="resources" className="mt-12 space-y-10 scroll-mt-24">
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-7">
            <h2 className="font-editorial flex items-center gap-2 text-2xl font-semibold text-ink">
              <AlertTriangle className="h-5 w-5 text-amber-500" aria-hidden="true" />
              Troubleshooting Common Errors
            </h2>
            <div className="mt-4 space-y-3">
              {blueprint.troubleshooting.map((item) => (
                <div
                  key={item.error}
                  className="rounded-xl border border-edge bg-surface-secondary/60 p-4"
                >
                  <p className="text-sm font-semibold text-ink">{item.error}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    <strong className="text-ink">Cause:</strong> {item.cause}
                  </p>
                  <p className="mt-1 text-xs text-verified">
                    <strong>Solution:</strong> {item.solution}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-6 lg:col-span-5">
            <div>
              <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-ink">
                <BookOpen className="h-5 w-5 text-accent-text" aria-hidden="true" />
                Verified Documentation &amp; Tutorials
              </h2>
              <div className="mt-4 space-y-2.5">
                {blueprint.officialDocs.map((doc) => (
                  <a
                    key={doc.url}
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 rounded-lg border border-edge bg-surface-secondary/50 px-3.5 py-2.5 text-xs transition-colors hover:border-accent-border hover:bg-surface-hover"
                  >
                    <div>
                      <p className="font-semibold text-ink">{doc.label}</p>
                      <p className="text-[11px] text-ink-subtle">{doc.source}</p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-accent-text" aria-hidden="true" />
                  </a>
                ))}
              </div>

              {relatedTutorials.length > 0 && (
                <div className="mt-6 border-t border-edge pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                    Related Learn Tutorials
                  </p>
                  <div className="mt-2.5 space-y-2">
                    {relatedTutorials.map((tut) => (
                      <Link
                        key={tut.slug}
                        href={`/learn/${tut.slug}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-edge px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-accent-border hover:text-accent-text"
                      >
                        <span>{tut.title}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        <RelatedVideosSection
          title={`Watch ${blueprint.title} Video Tutorials`}
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />

        {relatedBlueprints.length > 0 && (
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              Related Automation Blueprints
            </h2>
            <div className="mt-4 grid gap-5 md:grid-cols-3">
              {relatedBlueprints.map((rel) => {
                const RelIcon = AUTOMATION_ICON_MAP[rel.iconKey] ?? Workflow;
                return (
                  <Link
                    key={rel.slug}
                    href={`/build/automation/${rel.slug}`}
                    className="group block h-full"
                  >
                    <Card variant="interactive" className="flex h-full flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                            <RelIcon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <Badge tone={DIFFICULTY_TONE[rel.difficulty]}>
                            {rel.difficulty}
                          </Badge>
                        </div>
                        <h3 className="font-editorial mt-3 text-lg font-semibold text-ink group-hover:text-accent-text">
                          {rel.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                          {rel.tagline}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent-text">
                        Inspect Blueprint <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
