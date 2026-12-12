import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { learningProgress } from "@/db/schema";

const progressSchema = z.object({
  tutorialMetadataId: z.string().uuid(),
  completedSteps: z.array(z.string()).max(100),
  progressPercent: z.number().int().min(0).max(100),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const parsed = progressSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid progress payload" }, { status: 400 });
  }

  const status =
    parsed.data.progressPercent === 100
      ? "completed"
      : parsed.data.progressPercent > 0
        ? "in_progress"
        : "not_started";

  try {
    const [row] = await db
      .insert(learningProgress)
      .values({
        userId: session.user.id,
        tutorialMetadataId: parsed.data.tutorialMetadataId,
        completedSteps: parsed.data.completedSteps,
        progressPercent: parsed.data.progressPercent,
        status,
        completedAt: status === "completed" ? new Date() : null,
      })
      .onConflictDoUpdate({
        target: [learningProgress.userId, learningProgress.tutorialMetadataId],
        set: {
          completedSteps: parsed.data.completedSteps,
          progressPercent: parsed.data.progressPercent,
          status,
          lastAccessedAt: new Date(),
          completedAt: status === "completed" ? new Date() : null,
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
