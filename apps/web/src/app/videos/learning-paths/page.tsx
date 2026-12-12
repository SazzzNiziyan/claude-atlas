import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { LearningPathChecklist } from "@/components/videos/LearningPathChecklist";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs } from "@/components/ui/primitives";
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
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Video Learning Hub", href: "/videos" },
          { label: "Learning Paths" },
        ]}
      />

      <div className="border-b border-edge pb-6">
        <Badge tone="terracotta">Structured Multi-Format Curriculum</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          Video-Based Learning Paths
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Combine official masterclasses, documentation, tool setup, written guides, and hands-on projects.
        </p>
        <SectionNav section="learn" />
      </div>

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
