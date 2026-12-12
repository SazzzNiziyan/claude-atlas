import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import {
  categories,
  comments,
  discoveryRuns,
  notifications,
  reviewQueues,
  submissions,
  tools,
  videos,
} from "@/db/schema";
import { hasPermission, recordAuditLog } from "@/lib/rbac";
import { GENAI_TIMEOUT_MS, internalServiceToken } from "@/lib/internal-service";

const decisionSchema = z.object({
  queueId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  notes: z.string().max(1000).default(""),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (!hasPermission(session.user.permissions, "discovery:approve")) {
    return NextResponse.json({ error: "Forbidden: missing discovery:approve" }, { status: 403 });
  }

  const parsed = decisionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review decision" }, { status: 400 });
  }

  try {
    const [queueItem] = await db
      .select()
      .from(reviewQueues)
      .where(eq(reviewQueues.id, parsed.data.queueId))
      .limit(1);

    if (!queueItem) {
      return NextResponse.json({ error: "Review queue item not found" }, { status: 404 });
    }

    if (queueItem.queueType === "discovery_candidate" && queueItem.discoveryRunId) {
      const [run] = await db
        .select()
        .from(discoveryRuns)
        .where(eq(discoveryRuns.id, queueItem.discoveryRunId))
        .limit(1);

      if (run) {
        const genaiUrl = process.env.GENAI_SERVICE_URL ?? "http://localhost:8000";
        const internalToken = internalServiceToken();
        await fetch(`${genaiUrl}/v1/discovery/resume`, {
      signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.admin),
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${internalToken}`,
          },
          body: JSON.stringify({
            thread_id: run.threadId,
            decision: parsed.data.decision,
            reviewer_id: session.user.id,
            notes: parsed.data.notes,
          }),
        });
      }
    } else if (queueItem.queueType === "community_submission" && queueItem.submissionId) {
      const [sub] = await db
        .select()
        .from(submissions)
        .where(eq(submissions.id, queueItem.submissionId))
        .limit(1);

      if (sub) {
        if (parsed.data.decision === "approved") {
          const payload = sub.payload as Record<string, string>;
          const [cat] = await db
            .select({ id: categories.id })
            .from(categories)
            .where(eq(categories.slug, payload.categorySlug ?? "mcp-servers"))
            .limit(1);
          const fallbackCat = cat ?? (await db.select({ id: categories.id }).from(categories).limit(1))[0];

          const [createdTool] = await db
            .insert(tools)
            .values({
              slug: sub.proposedSlug,
              name: sub.title,
              toolType: sub.submissionType,
              tagline: payload.tagline ?? sub.title,
              description: payload.description ?? sub.title,
              categoryId: fallbackCat.id,
              authorId: sub.submitterId,
              officialUrl: sub.sourceUrl,
              pricingModel: (payload.pricingModel as "free" | "open_source" | "freemium" | "paid") ?? "open_source",
              installCommand: payload.installCommand ?? null,
              verificationStatus: "verified",
              publicationStatus: "published",
              evidenceSummary: `Approved by moderator ${session.user.username}`,
              verifiedAt: new Date(),
            })
            .onConflictDoUpdate({
              target: tools.slug,
              set: { publicationStatus: "published", verificationStatus: "verified", updatedAt: new Date() },
            })
            .returning({ id: tools.id });

          await db
            .update(submissions)
            .set({
              status: "approved",
              reviewerId: session.user.id,
              reviewNotes: parsed.data.notes,
              approvedToolId: createdTool.id,
              updatedAt: new Date(),
            })
            .where(eq(submissions.id, sub.id));

          await db.insert(notifications).values({
            userId: sub.submitterId,
            notificationType: "submission_approved",
            title: `Submission approved: ${sub.title}`,
            body: "Your community listing has passed moderation and is now live in the directory.",
            linkUrl: `/discover/${sub.proposedSlug}`,
          });
        } else {
          await db
            .update(submissions)
            .set({
              status: "rejected",
              reviewerId: session.user.id,
              reviewNotes: parsed.data.notes,
              updatedAt: new Date(),
            })
            .where(eq(submissions.id, sub.id));
        }
      }
    } else if (queueItem.queueType === "video_candidate") {
      const videoId = (queueItem.candidatePayload as Record<string, string>).videoId;
      if (videoId) {
        await db
          .update(videos)
          .set({
            reviewStatus: parsed.data.decision,
            publicationStatus: parsed.data.decision === "approved" ? "published" : "archived",
            updatedAt: new Date(),
          })
          .where(eq(videos.id, videoId));
      }
    } else if (queueItem.queueType === "reported_content") {
      const commentId = (queueItem.candidatePayload as Record<string, string>).commentId;
      if (commentId) {
        await db
          .update(comments)
          .set({
            moderationStatus: parsed.data.decision === "approved" ? "visible" : "hidden",
            isReported: false,
          })
          .where(eq(comments.id, commentId));
      }
    }

    await db
      .update(reviewQueues)
      .set({
        status: parsed.data.decision,
        assignedReviewerId: session.user.id,
        decisionNotes: parsed.data.notes,
        decidedAt: new Date(),
      })
      .where(eq(reviewQueues.id, queueItem.id));

    await recordAuditLog({
      actorId: session.user.id,
      action: `review_queue.${parsed.data.decision}`,
      resourceType: "review_queue",
      resourceId: queueItem.id,
      metadata: { queueType: queueItem.queueType, notes: parsed.data.notes },
    });

    return NextResponse.json({ status: parsed.data.decision });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Review update failed" },
      { status: 503 },
    );
  }
}
