import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { comments } from "@/db/schema";
import { errorResponse } from "@/lib/api-errors";
import { reportComment } from "@/lib/comment-reports";
import { limitUserAction } from "@/lib/rate-limit";

const commentSchema = z
  .object({
    targetType: z.enum(["tool", "tutorial", "discussion"]),
    toolId: z.string().uuid().optional(),
    tutorialMetadataId: z.string().uuid().optional(),
    parentId: z.string().uuid().optional(),
    body: z.string().min(2).max(2000),
  })
  // The target id must match targetType, otherwise comments attach to the wrong
  // resource or become orphaned "tool" comments with no tool.
  .refine(
    (c) =>
      (c.targetType === "tool" && !!c.toolId && !c.tutorialMetadataId) ||
      (c.targetType === "tutorial" && !!c.tutorialMetadataId && !c.toolId) ||
      (c.targetType === "discussion" && !c.toolId && !c.tutorialMetadataId),
    { message: "toolId / tutorialMetadataId must match targetType." },
  );

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const limited = await limitUserAction(session.user.id, "comment");
  if (limited) return limited;

  const parsed = commentSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid comment payload" }, { status: 400 });
  }

  try {
    if (parsed.data.parentId) {
      const [parent] = await db
        .select({
          targetType: comments.targetType,
          toolId: comments.toolId,
          tutorialMetadataId: comments.tutorialMetadataId,
        })
        .from(comments)
        .where(eq(comments.id, parsed.data.parentId))
        .limit(1);
      const sameThread =
        parent &&
        parent.targetType === parsed.data.targetType &&
        parent.toolId === (parsed.data.toolId ?? null) &&
        parent.tutorialMetadataId === (parsed.data.tutorialMetadataId ?? null);
      if (!sameThread) {
        return NextResponse.json(
          { error: "parentId must reference a comment on the same target." },
          { status: 400 },
        );
      }
    }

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
    return errorResponse(err, "comments");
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
  const limited = await limitUserAction(session.user.id, "report");
  if (limited) return limited;

  const parsed = reportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report payload" }, { status: 400 });
  }

  try {
    const outcome = await reportComment(session.user.id, parsed.data.commentId, parsed.data.reason);
    return NextResponse.json(outcome);
  } catch (err) {
    return errorResponse(err, "comments");
  }
}
