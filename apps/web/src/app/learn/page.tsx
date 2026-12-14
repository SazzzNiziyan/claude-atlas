import { Suspense } from "react";
import Link from "next/link";
import { BookOpen, Clock, ExternalLink, GraduationCap, Newspaper, PlayCircle, Sparkles } from "lucide-react";
import { auth } from "@/auth";
import { OpenAssistantButton } from "@/components/assistant/OpenAssistantButton";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { LearnSearchClient } from "@/components/learn/LearnSearchClient";
import { Badge, Card, LoadingSkeleton } from "@/components/ui/primitives";
import { CourseCardSkeleton } from "@/components/ui/skeletons";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";
import { buildMetadata } from "@/lib/seo";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Learn Hub — Courses, Academy & Technical Guides | Claude Atlas",
  description:
    "Goal-based course recommender, official Claude Academy tracks, structured tutorials, and verified technical learning paths.",
  path: "/learn",
});

function LearnFilteredSkeleton() {
  return (
    <div className="mt-6" aria-busy="true" aria-label="Loading filtered courses and tutorials">
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <LoadingSkeleton key={i} className="h-8 w-24 rounded-full" />
        ))}
      </div>
      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <CourseCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

export default async function LearnPage({
  searchParams,
}: {
  searchParams: Promise<{ difficulty?: string; type?: string }>;
}) {
  const params = await searchParams;
  const difficulty = params.difficulty ?? "all";
  const contentType = params.type ?? "all";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Learn" }]}
        badge={
          <>
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            Courses &amp; Academy
          </>
        }
        title="Courses, Tutorials, Learning Paths & Technical Guides"
        description="Structured AI engineering curriculum, official Claude Academy course tracks, interactive video workshops, and verified technical documentation."
        actions={
          <>
            <Link
              href="/videos/learning-paths"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Explore Learning Paths
            </Link>
            <Link
              href="/videos"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink transition-colors hover:bg-muted"
            >
              <PlayCircle className="h-4 w-4 text-accent-text" aria-hidden="true" />
              YouTube Learning Hub
            </Link>
            <Link
              href="/blog"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink transition-colors hover:bg-muted"
            >
              <Newspaper className="h-4 w-4 text-accent-text" aria-hidden="true" />
              AI News &amp; Blog
            </Link>
            <Link
              href="/mastery"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink transition-colors hover:bg-muted"
            >
              <Sparkles className="h-4 w-4 text-accent-text" aria-hidden="true" />
              Prompt Mastery
            </Link>
            <OpenAssistantButton
              label="Ask AI Assistant"
              prefillQuery="Recommend a learning path for Claude Code and MCP servers."
            />
          </>
        }
        sectionNav="learn"
      />

      {/* Keep recommender outside keyed Suspense so filter navigation preserves user input & results */}
      <LearnSearchClient />

      <Suspense key={`${difficulty}:${contentType}`} fallback={<LearnFilteredSkeleton />}>
        <LearnFilteredCatalog difficulty={difficulty} contentType={contentType} />
      </Suspense>
    </div>
  );
}

async function LearnFilteredCatalog({
  difficulty,
  contentType,
}: {
  difficulty: string;
  contentType: string;
}) {
  const [session, { tutorials }, { tools: academyCourses }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listTutorialsMetadata({ difficulty, contentType }),
    listPublishedTools({ toolType: "course", difficulty, withCount: false }),
    getRelatedVideosForTopic(["academy", "claude", "claude code", "langchain"], { limit: 3 }),
  ]);

  return (
    <>

      <div className="mt-6 flex flex-wrap gap-2">
        {["all", "beginner", "intermediate", "advanced"].map((lvl) => (
          <Link
            key={lvl}
            href={`/learn?difficulty=${lvl}&type=${contentType}`}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize transition-colors ${
              difficulty === lvl
                ? "border-accent bg-accent text-on-accent"
                : "border-edge bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            {lvl === "all" ? "All Levels" : lvl}
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {tutorials.map((tut) => (
          <Link key={tut.slug} href={`/learn/${tut.slug}`} className="block">
            <Card variant="interactive" className="flex h-full flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="neutral">{tut.contentType.replace("_", " ")}</Badge>
                  <Badge tone="terracotta" className="capitalize">
                    {tut.difficulty}
                  </Badge>
                </div>
                <h2 className="font-editorial mt-4 text-xl font-semibold text-ink">
                  {tut.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {tut.summary}
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-edge pt-4 text-xs text-ink-subtle">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {tut.estimatedMinutes} min
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-accent-text">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Start Guide
                </span>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {/* Official Claude Academy Course Directory */}
      <section className="mt-14 border-t border-edge pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="verified">
              <GraduationCap className="h-3 w-3" aria-hidden="true" />
              Official Claude Academy ({academyCourses.length})
            </Badge>
            <h2 className="font-editorial mt-3 text-3xl font-semibold text-ink">
              Claude Academy Courses &amp; Certificates
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-ink-muted">
              Indexed from academy.claude.com public sitemap metadata with direct links to the official courses and companion video tracks.
            </p>
          </div>
          <Link
            href="/videos/learning-paths"
            className="inline-flex h-10 items-center rounded-lg border border-edge-strong bg-surface px-4 text-xs font-medium text-ink hover:bg-elevated"
          >
            View Structured Video Learning Paths &rarr;
          </Link>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {academyCourses.map((course) => (
            <Card key={course.slug} variant="interactive" className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="verified">Official Academy</Badge>
                  <Badge tone="neutral" className="capitalize">
                    {course.difficulty}
                  </Badge>
                </div>
                <Link href={`/discover/${course.slug}`} className="group mt-3 block">
                  <h3 className="font-editorial text-lg font-semibold text-ink group-hover:text-accent-text">
                    {course.name}
                  </h3>
                </Link>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {course.tagline}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-edge pt-3 text-xs">
                <Link
                  href={`/discover/${course.slug}`}
                  className="font-medium text-accent-text hover:underline"
                >
                  Course Summary
                </Link>
                <a
                  href={course.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-ink hover:text-accent-text"
                >
                  Open on Academy
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <div className="mt-14">
        <RelatedVideosSection
          title="Featured Academy &amp; Course Video Companions"
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>
    </>
  );
}
