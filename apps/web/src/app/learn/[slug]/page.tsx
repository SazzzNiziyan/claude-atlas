import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { PortableText } from "@portabletext/react";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/auth";
import { KnowledgeQuiz, type QuizQuestion } from "@/components/interactive/KnowledgeQuiz";
import { TutorialProgressTracker } from "@/components/learn/TutorialProgressTracker";
import { CodeBlock } from "@/components/ui/code-block";
import { AlertBanner, Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { db } from "@/db";
import { bookmarks, learningProgress } from "@/db/schema";
import { getTutorialMetadataBySlug } from "@/lib/catalog";
import { fetchSanityDocumentBySlug, isSanityConfigured } from "@/lib/sanity";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

const DEFAULT_STEPS = [
  {
    stepKey: "step-1-architecture",
    heading: "1. Understand the Architectural Boundary",
    instructions: "Review system requirements, permissions, and failure modes before writing code.",
  },
  {
    stepKey: "step-2-implementation",
    heading: "2. Implement with Deterministic Schemas",
    instructions: "Use strict TypeScript/Pydantic contracts and bounded tool scopes.",
  },
  {
    stepKey: "step-3-verification",
    heading: "3. Verify & Measure Results",
    instructions: "Run automated tests, check latency/token metrics, and validate citations or outputs.",
  },
];

export default async function TutorialDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth().catch(() => null);
  const { tutorial } = await getTutorialMetadataBySlug(slug);

  if (!tutorial) {
    notFound();
  }

  const [sanityDoc, relatedVideos] = await Promise.all([
    fetchSanityDocumentBySlug(slug).catch(() => null),
    getRelatedVideosForTopic([tutorial.title, tutorial.module, slug], { limit: 3 }),
  ]);

  const quizQuestions: QuizQuestion[] = [
    {
      id: `${slug}-q1`,
      prompt: `What architectural principle matters most when applying "${tutorial.title}" in production?`,
      options: [
        "Enforce schema validation, explicit boundaries, and repeatable verification in code",
        "Rely solely on system prompt wording to uphold critical security limits",
        "Auto-publish unverified agent outputs without human approval",
      ],
      correctIndex: 0,
      explanation:
        "Deterministic host validation, allowlists, and human review gates protect production systems reliably even under adversarial inputs.",
    },
    {
      id: `${slug}-q2`,
      prompt: "How should you keep costs and context quality predictable across multi-step workflows?",
      options: [
        "Inject full raw documents and unbounded tool logs on every turn",
        "Place stable instructions in static prefixes for prompt caching and isolate sub-tasks cleanly",
        "Always run the largest frontier model at temperature 1.0 for every classification step",
      ],
      correctIndex: 1,
      explanation:
        "Ordering static instructions ahead of dynamic user input maximizes prompt cache hits while subagent/chunk pruning avoids context rot.",
    },
  ];

  let initialCompletedSteps: string[] = [];
  let initialBookmarked = false;
  if (session?.user?.id && !tutorial.id.startsWith("ref-")) {
    try {
      const [prog] = await db
        .select()
        .from(learningProgress)
        .where(
          and(
            eq(learningProgress.userId, session.user.id),
            eq(learningProgress.tutorialMetadataId, tutorial.id),
          ),
        )
        .limit(1);
      if (prog) {
        initialCompletedSteps = prog.completedSteps;
      }

      const [bm] = await db
        .select({ id: bookmarks.id })
        .from(bookmarks)
        .where(
          and(
            eq(bookmarks.userId, session.user.id),
            eq(bookmarks.tutorialMetadataId, tutorial.id),
          ),
        )
        .limit(1);
      initialBookmarked = Boolean(bm);
    } catch {
      // keep defaults
    }
  }

  const steps = sanityDoc?.steps?.length ? sanityDoc.steps : DEFAULT_STEPS;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 [&>nav]:mb-0">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Learn", href: "/learn" },
            { label: sanityDoc?.title ?? tutorial.title },
          ]}
        />
        <Link
          href="/learn"
          aria-label="Back to Learn"
          className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-edge-strong hover:bg-surface-hover hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
          Back to Learn
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge tone="terracotta">{tutorial.contentType.replace("_", " ")}</Badge>
        <Badge tone="neutral" className="capitalize">
          {tutorial.difficulty}
        </Badge>
        <Badge tone="neutral">{tutorial.estimatedMinutes} min</Badge>
        <Badge tone="neutral" className="font-mono-code">
          Sanity ID: {tutorial.sanityDocumentId}
        </Badge>
      </div>

      <h1 className="font-editorial mt-4 max-w-3xl text-4xl font-semibold text-ink">
        {sanityDoc?.title ?? tutorial.title}
      </h1>
      <p className="mt-3 max-w-3xl text-lg text-ink-muted">
        {sanityDoc?.summary ?? tutorial.summary}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Comfortable 65ch Reading Column */}
        <div className="min-w-0 space-y-6 lg:col-span-8">
          <Card id="overview" className="p-6 sm:p-8">
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              Editorial Brief &amp; Architecture Notes
            </h2>
            {sanityDoc?.body && Array.isArray(sanityDoc.body) ? (
              <div className="prose dark:prose-invert mt-4 max-w-[65ch] text-sm leading-7 text-ink-muted">
                <PortableText value={sanityDoc.body as never} />
              </div>
            ) : (
              <div className="mt-4 max-w-[65ch] space-y-4 text-sm leading-7 text-ink-muted">
                <AlertBanner tone="info">
                  <strong>Editorial Source of Truth (Sanity CMS):</strong>{" "}
                  {isSanityConfigured()
                    ? `No published Sanity document matched slug "${slug}" yet; create document ID "${tutorial.sanityDocumentId}" in Sanity Studio.`
                    : "Sanity CMS is not configured in local environment variables (NEXT_PUBLIC_SANITY_PROJECT_ID). PostgreSQL stores relational metadata (tutorials_metadata) without duplicating editorial body text."}
                </AlertBanner>
                <p>
                  Follow the structured implementation milestones below and track your completion cleanly inside your Claude Atlas learning dashboard.
                </p>
                <CodeBlock
                  code={`# Quick reference check for module "${tutorial.module}"\npnpm --filter @claude-atlas/web typecheck\npnpm --filter @claude-atlas/web test`}
                  label="verification"
                />
              </div>
            )}
          </Card>

          <div id="milestones">
            <TutorialProgressTracker
              tutorialMetadataId={tutorial.id}
              steps={steps}
              initialCompletedSteps={initialCompletedSteps}
              initialBookmarked={initialBookmarked}
              isAuthenticated={Boolean(session?.user?.id)}
            />
          </div>

          <div id="knowledge-check">
            <KnowledgeQuiz
              title={`Knowledge Check: ${tutorial.title}`}
              questions={quizQuestions}
            />
          </div>
        </div>

        {/* Sticky Table of Contents Sidebar */}
        <aside aria-label="Table of contents" className="lg:col-span-4">
          <Card className="sticky top-24 p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              On This Page
            </h2>
            <nav className="mt-3 space-y-1.5 text-sm">
              <a
                href="#overview"
                className="block rounded-md px-2.5 py-1.5 text-ink-muted hover:bg-elevated hover:text-ink"
              >
                Overview &amp; Editorial Notes
              </a>
              <a
                href="#milestones"
                className="block rounded-md px-2.5 py-1.5 font-medium text-ink-muted hover:bg-elevated hover:text-ink"
              >
                Implementation Milestones ({steps.length})
              </a>
              <a
                href="#knowledge-check"
                className="block rounded-md px-2.5 py-1.5 font-medium text-ink-muted hover:bg-elevated hover:text-ink"
              >
                Knowledge Check Quiz
              </a>
              <ul className="space-y-1 border-l border-edge pl-3">
                {steps.map((s) => (
                  <li key={s.stepKey}>
                    <a
                      href={`#milestone-${s.stepKey}`}
                      className="block py-1 text-xs text-ink-subtle hover:text-accent-text"
                    >
                      {s.heading}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </Card>
        </aside>
      </div>

      <div className="mt-12">
        <RelatedVideosSection
          title="Related Video Walkthroughs"
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>
    </div>
  );
}
