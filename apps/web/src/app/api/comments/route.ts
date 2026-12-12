import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { comments, reviewQueues } from "@/db/schema";

const commentSchema = z.object({
  targetType: z.enum(["tool", "tutorial", "discussion"]),
  toolId: z.string().uuid().optional(),
  tutorialMetadataId: z.string().uuid().optional(),
  parentId: z.string().uuid().optional(),
  body: z.string().min(2).max(2000),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const parsed = commentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid comment payload" }, { status: 400 });
  }

  try {
    const [created] = await db
      .insert(comments)
      .values({
        userId: session.user.id,
        targetType: parsed.data.targetType,
        toolId: parsed.data.toolId ?? null,
        tutorialMetadataId: parsed.data.tutorialMetadataId ?? null,
        parentId: parsed.data.parentId ?? null,
        body: parsed.data.body.trim(),
      })
      .returning();

    return NextResponse.json({ comment: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database unavailable" },
      { status: 503 },
    );
  }
}

const reportSchema = z.object({
  commentId: z.string().uuid(),
  reason: z.string().min(3).max(500),
});

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const parsed = reportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report payload" }, { status: 400 });
  }

  try {
    await db
      .update(comments)
      .set({ isReported: true, moderationStatus: "flagged" })
      .where(eq(comments.id, parsed.data.commentId));

    await db.insert(reviewQueues).values({
      queueType: "reported_content",
      candidateTitle: `Reported comment ${parsed.data.commentId}`,
      candidatePayload: { commentId: parsed.data.commentId },
      evidence: { reportedBy: session.user.id, reason: parsed.data.reason },
      status: "pending",
    });

    return NextResponse.json({ reported: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database unavailable" },
      { status: 503 },
    );
  }
}
