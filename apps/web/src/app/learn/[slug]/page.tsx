import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { PortableText } from "@portabletext/react";
import { auth } from "@/auth";
import { TutorialProgressTracker } from "@/components/learn/TutorialProgressTracker";
import { Badge, Card } from "@/components/ui/primitives";
import { db } from "@/db";
import { bookmarks, learningProgress } from "@/db/schema";
import { getTutorialMetadataBySlug } from "@/lib/catalog";
import { fetchSanityDocumentBySlug, isSanityConfigured } from "@/lib/sanity";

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

  const sanityDoc = await fetchSanityDocumentBySlug(slug).catch(() => null);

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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/learn" className="text-xs font-medium text-[#C2593F] hover:underline">
        &larr; Back to Education Hub
      </Link>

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

      <h1 className="font-editorial mt-4 text-4xl font-semibold text-[#1A1918]">
        {sanityDoc?.title ?? tutorial.title}
      </h1>
      <p className="mt-3 text-lg text-[#5E5A54]">
        {sanityDoc?.summary ?? tutorial.summary}
      </p>

      <div className="mt-8 space-y-6">
        <Card className="p-6 sm:p-8">
          {sanityDoc?.body && Array.isArray(sanityDoc.body) ? (
            <div className="prose max-w-none text-sm leading-7 text-[#2E2C29]">
              <PortableText value={sanityDoc.body as never} />
            </div>
          ) : (
            <div className="space-y-4 text-sm leading-7 text-[#4B4742]">
              <p>
                <strong>Editorial Source of Truth (Sanity CMS):</strong>{" "}
                {isSanityConfigured()
                  ? `No published Sanity document matched slug "${slug}" yet; create document ID "${tutorial.sanityDocumentId}" in Sanity Studio.`
                  : "Sanity CMS is not configured in local environment variables (`NEXT_PUBLIC_SANITY_PROJECT_ID`). PostgreSQL stores only relational metadata (`tutorials_metadata`) without duplicating editorial body text."}
              </p>
              <p>
                Follow the structured implementation milestones below and track your
                completion inside your Claude Atlas learning dashboard.
              </p>
            </div>
          )}
        </Card>

        <TutorialProgressTracker
          tutorialMetadataId={tutorial.id}
          steps={steps}
          initialCompletedSteps={initialCompletedSteps}
          initialBookmarked={initialBookmarked}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>
    </div>
  );
}
