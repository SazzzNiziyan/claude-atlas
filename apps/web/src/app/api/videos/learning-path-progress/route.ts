import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { userLearningPathProgress } from "@/db/schema";

const schema = z.object({
  learningPathId: z.string().uuid(),
  completedStepKeys: z.array(z.string()).max(100),
  progressPercent: z.number().int().min(0).max(100),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid learning path progress payload" }, { status: 400 });
  }

  try {
    const [row] = await db
      .insert(userLearningPathProgress)
      .values({
        userId: session.user.id,
        learningPathId: parsed.data.learningPathId,
        completedStepKeys: parsed.data.completedStepKeys,
        progressPercent: parsed.data.progressPercent,
        completedAt: parsed.data.progressPercent === 100 ? new Date() : null,
      })
      .onConflictDoUpdate({
        target: [userLearningPathProgress.userId, userLearningPathProgress.learningPathId],
        set: {
          completedStepKeys: parsed.data.completedStepKeys,
          progressPercent: parsed.data.progressPercent,
          lastAccessedAt: new Date(),
          completedAt: parsed.data.progressPercent === 100 ? new Date() : null,
        },
      })
      .returning();

    return NextResponse.json({ progress: row });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database unavailable" },
      { status: 503 },
    );
  }
}
