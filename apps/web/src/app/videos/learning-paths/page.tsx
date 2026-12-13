import Link from "next/link";
import { eq } from "drizzle-orm";
import { BookOpen, GraduationCap } from "lucide-react";
import { auth } from "@/auth";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { LearningPathChecklist } from "@/components/videos/LearningPathChecklist";
import { db } from "@/db";
import { userLearningPathProgress } from "@/db/schema";
import { listVideoLearningPaths } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function VideoLearningPathsPage() {
  const session = await auth().catch(() => null);
  const paths = await listVideoLearningPaths();

  const progressMap = new Map<string, string[]>();
  if (session?.user?.id) {
    try {
      const rows = await db
        .select({
          learningPathId: userLearningPathProgress.learningPathId,
          completedStepKeys: userLearningPathProgress.completedStepKeys,
        })
        .from(userLearningPathProgress)
        .where(eq(userLearningPathProgress.userId, session.user.id));
      for (const r of rows) {
        progressMap.set(r.learningPathId, r.completedStepKeys);
      }
    } catch {
      // keep defaults
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Learn", href: "/learn" },
          { label: "YouTube Learning Hub", href: "/videos" },
          { label: "Learning Paths" },
        ]}
        backLink={{ label: "Back to YouTube Learning Hub", href: "/videos" }}
        badge="Structured Multi-Format Curriculum"
        title="Video-Based Learning Paths"
        description="Combine official masterclasses, documentation, tool setup, written guides, and hands-on projects with persistent step tracking."
        actions={
          <>
            <Link
              href="/learn"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-hover"
            >
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              Courses &amp; Academy
            </Link>
            <Link
              href="/videos/topics"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink hover:bg-muted"
            >
              <BookOpen className="h-4 w-4 text-accent-text" aria-hidden="true" />
              Browse Video Topics
            </Link>
          </>
        }
        sectionNav="learn"
      />

      <div className="mt-8 space-y-8">
        {paths.map((lp) => (
          <LearningPathChecklist
            key={lp.slug}
            path={lp}
            initialCompletedKeys={progressMap.get(lp.id) ?? []}
            isAuthenticated={Boolean(session?.user?.id)}
          />
        ))}
      </div>
    </div>
  );
}
