import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { comments, reviewQueues } from "@/db/schema";
import { ApiError } from "@/lib/api-errors";

/**
 * Distinct reporters needed before a comment is hidden from public views pending
 * moderation. A single report only queues it for review, so one member cannot
 * unilaterally hide another member's comment.
 */
export const REPORTS_TO_AUTO_FLAG = 3;

export type ReportOutcome = { reported: true; alreadyReported: boolean; flagged: boolean };

export async function reportComment(
  reporterId: string,
  commentId: string,
  reason: string,
): Promise<ReportOutcome> {
  return db.transaction(async (tx) => {
    // Serialise reports for the same comment so the duplicate check and the
    // reporter count below cannot race.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`comment-report:${commentId}`}))`);

    const [comment] = await tx
      .select({ id: comments.id, moderationStatus: comments.moderationStatus })
      .from(comments)
      .where(eq(comments.id, commentId))
      .limit(1);
    if (!comment) throw new ApiError(404, "Comment not found");

    const isReportOf = and(
      eq(reviewQueues.queueType, "reported_content"),
      sql`${reviewQueues.candidatePayload}->>'commentId' = ${commentId}`,
    );

    const [duplicate] = await tx
      .select({ id: reviewQueues.id })
      .from(reviewQueues)
      .where(and(isReportOf, sql`${reviewQueues.evidence}->>'reportedBy' = ${reporterId}`))
      .limit(1);
    if (duplicate) {
      return { reported: true, alreadyReported: true, flagged: comment.moderationStatus === "flagged" };
    }

    await tx.insert(reviewQueues).values({
      queueType: "reported_content",
      candidateTitle: `Reported comment ${commentId}`,
      candidatePayload: { commentId },
      evidence: { reportedBy: reporterId, reason },
      status: "pending",
    });

    const [{ reporters }] = await tx
      .select({ reporters: sql<number>`count(DISTINCT ${reviewQueues.evidence}->>'reportedBy')::int` })
      .from(reviewQueues)
      .where(and(isReportOf, eq(reviewQueues.status, "pending")));

    const flag = comment.moderationStatus === "visible" && reporters >= REPORTS_TO_AUTO_FLAG;
    await tx
      .update(comments)
      .set(flag ? { isReported: true, moderationStatus: "flagged" } : { isReported: true })
      .where(eq(comments.id, commentId));

    return { reported: true, alreadyReported: false, flagged: flag || comment.moderationStatus === "flagged" };
  });
}
