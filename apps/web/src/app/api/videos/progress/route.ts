import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { userVideoProgress } from "@/db/schema";

const schema = z.object({
  videoId: z.string().uuid(),
  progressPercent: z.number().int().min(0).max(100),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid video progress payload" }, { status: 400 });
  }

  const status =
    parsed.data.progressPercent === 100
      ? "completed"
      : parsed.data.progressPercent > 0
        ? "in_progress"
        : "not_started";

  try {
    const [row] = await db
      .insert(userVideoProgress)
      .values({
        userId: session.user.id,
        videoId: parsed.data.videoId,
        status,
        progressPercent: parsed.data.progressPercent,
        completedAt: status === "completed" ? new Date() : null,
      })
      .onConflictDoUpdate({
        target: [userVideoProgress.userId, userVideoProgress.videoId],
        set: {
          status,
          progressPercent: parsed.data.progressPercent,
          lastWatchedAt: new Date(),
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
