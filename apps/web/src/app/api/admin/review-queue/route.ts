import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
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
import { ApiError, errorResponse } from "@/lib/api-errors";
import { GENAI_TIMEOUT_MS, internalServiceToken } from "@/lib/internal-service";
import { hasPermission, recordAuditLog } from "@/lib/rbac";

const decisionSchema = z.object({
  queueId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  notes: z.string().max(1000).default(""),
});

type Decision = z.infer<typeof decisionSchema>;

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
  const input: Decision = parsed.data;
  const reviewerId = session.user.id;
  const reviewerName = session.user.username;

  try {
    // All DB effects of a decision commit or roll back together. The first statement
    // atomically claims the item, so concurrent or repeated decisions cannot both apply.
    const { queueItem, discoveryThreadId } = await db.transaction(async (tx) => {
      const [claimed] = await tx
        .update(reviewQueues)
        .set({
          status: input.decision,
          assignedReviewerId: reviewerId,
          decisionNotes: input.notes,
          decidedAt: new Date(),
        })
        .where(and(eq(reviewQueues.id, input.queueId), eq(reviewQueues.status, "pending")))
        .returning();

      if (!claimed) {
        const [existing] = await tx
          .select({ status: reviewQueues.status })
          .from(reviewQueues)
          .where(eq(reviewQueues.id, input.queueId))
          .limit(1);
        if (!existing) throw new ApiError(404, "Review queue item not found");
        throw new ApiError(409, `Review queue item was already ${existing.status}.`);
      }

      let threadId: string | null = null;

      if (claimed.queueType === "discovery_candidate" && claimed.discoveryRunId) {
        const [run] = await tx
          .select({ threadId: discoveryRuns.threadId })
          .from(discoveryRuns)
          .where(eq(discoveryRuns.id, claimed.discoveryRunId))
          .limit(1);
        threadId = run?.threadId ?? null;
      } else if (claimed.queueType === "community_submission" && claimed.submissionId) {
        const [sub] = await tx
          .select()
          .from(submissions)
          .where(eq(submissions.id, claimed.submissionId))
          .limit(1);

        if (sub && input.decision === "approved") {
          const [slugTaken] = await tx
            .select({ id: tools.id })
            .from(tools)
            .where(eq(tools.slug, sub.proposedSlug))
            .limit(1);
          if (slugTaken) {
            // Previously this upserted and silently re-published the existing tool
            // (including archived/merged ones). Refuse instead; nothing is committed.
            throw new ApiError(
              409,
              `A tool with slug "${sub.proposedSlug}" already exists. Reject this submission or change its slug.`,
            );
          }

          const payload = sub.payload as Record<string, string>;
          const [cat] = await tx
            .select({ id: categories.id })
            .from(categories)
            .where(eq(categories.slug, payload.categorySlug ?? "mcp-servers"))
            .limit(1);
          const fallbackCat =
            cat ?? (await tx.select({ id: categories.id }).from(categories).limit(1))[0];
          if (!fallbackCat) {
            throw new ApiError(409, "No categories exist; create a category before approving submissions.");
          }

          const [createdTool] = await tx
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
              pricingModel:
                (payload.pricingModel as "free" | "open_source" | "freemium" | "paid") ?? "open_source",
              installCommand: payload.installCommand ?? null,
              originKind: "user_submitted",
              verificationStatus: "verified",
              publicationStatus: "published",
              evidenceSummary: `Approved by moderator ${reviewerName}`,
              verifiedAt: new Date(),
            })
            .returning({ id: tools.id });

          await tx
            .update(submissions)
            .set({
              status: "approved",
              reviewerId,
              reviewNotes: input.notes,
              approvedToolId: createdTool.id,
              updatedAt: new Date(),
            })
            .where(eq(submissions.id, sub.id));

          await tx.insert(notifications).values({
            userId: sub.submitterId,
            notificationType: "submission_approved",
            title: `Submission approved: ${sub.title}`,
            body: "Your community listing has passed moderation and is now live in the directory.",
            linkUrl: `/discover/${sub.proposedSlug}`,
          });
        } else if (sub) {
          await tx
            .update(submissions)
            .set({
              status: "rejected",
              reviewerId,
              reviewNotes: input.notes,
              updatedAt: new Date(),
            })
            .where(eq(submissions.id, sub.id));
        }
      } else if (claimed.queueType === "video_candidate") {
        const videoId = (claimed.candidatePayload as Record<string, string>).videoId;
        if (videoId) {
          await tx
            .update(videos)
            .set({
              reviewStatus: input.decision,
              publicationStatus: input.decision === "approved" ? "published" : "archived",
              updatedAt: new Date(),
            })
            .where(eq(videos.id, videoId));
        }
      } else if (claimed.queueType === "reported_content") {
        const commentId = (claimed.candidatePayload as Record<string, string>).commentId;
        if (commentId) {
          await tx
            .update(comments)
            .set({
              moderationStatus: input.decision === "approved" ? "visible" : "hidden",
              isReported: false,
            })
            .where(eq(comments.id, commentId));
        }
      }

      return { queueItem: claimed, discoveryThreadId: threadId };
    });

    // The LangGraph resume is an external side effect, so it runs only after the claim
    // committed (guaranteeing it happens at most once per item). If it fails, release
    // the claim so a moderator can retry instead of leaving the run suspended forever.
    if (discoveryThreadId) {
      const genaiUrl = process.env.GENAI_SERVICE_URL ?? "http://localhost:8000";
      let resumed = false;
      try {
        const res = await fetch(`${genaiUrl}/v1/discovery/resume`, {
          signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.admin),
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${internalServiceToken()}`,
          },
          body: JSON.stringify({
            thread_id: discoveryThreadId,
            decision: input.decision,
            reviewer_id: reviewerId,
            notes: input.notes,
          }),
        });
        resumed = res.ok;
      } catch (err) {
        console.error("[api] admin/review-queue discovery resume failed", err);
      }
      if (!resumed) {
        await db
          .update(reviewQueues)
          .set({ status: "pending", assignedReviewerId: null, decisionNotes: null, decidedAt: null })
          .where(eq(reviewQueues.id, queueItem.id));
        return NextResponse.json(
          { error: "The GenAI service did not accept the decision; the item is still pending." },
          { status: 502 },
        );
      }
    }

    await recordAuditLog({
      actorId: reviewerId,
      action: `review_queue.${input.decision}`,
      resourceType: "review_queue",
      resourceId: queueItem.id,
      metadata: { queueType: queueItem.queueType, notes: input.notes },
    });

    return NextResponse.json({ status: input.decision });
  } catch (err) {
    return errorResponse(err, "admin/review-queue");
  }
}
