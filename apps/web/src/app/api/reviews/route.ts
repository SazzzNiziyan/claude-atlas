import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { ratings, reviews, tools } from "@/db/schema";
import { errorResponse } from "@/lib/api-errors";
import { limitUserAction } from "@/lib/rate-limit";

const reviewSchema = z.object({
  toolId: z.string().uuid(),
  score: z.number().int().min(1).max(5),
  title: z.string().min(3).max(140),
  body: z.string().min(10).max(4000),
  pros: z.string().max(1000).optional(),
  cons: z.string().max(1000).optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const limited = await limitUserAction(session.user.id, "review");
  if (limited) return limited;

  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    let created = true;
    await db.transaction(async (tx) => {
      await tx
        .insert(ratings)
        .values({
          userId: session.user.id,
          toolId: parsed.data.toolId,
          score: parsed.data.score,
        })
        .onConflictDoUpdate({
          target: [ratings.userId, ratings.toolId],
          set: { score: parsed.data.score, updatedAt: new Date() },
        });

      // One review per user per tool: resubmitting edits the existing review.
      // The advisory lock serialises concurrent submissions from the same user.
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext(${`review:${session.user.id}:${parsed.data.toolId}`}))`,
      );
      const content = {
        title: parsed.data.title.trim(),
        body: parsed.data.body.trim(),
        pros: parsed.data.pros?.trim() ?? null,
        cons: parsed.data.cons?.trim() ?? null,
      };
      const [existing] = await tx
        .select({ id: reviews.id })
        .from(reviews)
        .where(and(eq(reviews.userId, session.user.id), eq(reviews.toolId, parsed.data.toolId)))
        .limit(1);
      if (existing) {
        await tx
          .update(reviews)
          .set({ ...content, updatedAt: new Date() })
          .where(eq(reviews.id, existing.id));
        created = false;
      } else {
        await tx.insert(reviews).values({
          userId: session.user.id,
          toolId: parsed.data.toolId,
          ...content,
        });
      }

      const [agg] = await tx
        .select({
          avg: sql<string>`ROUND(AVG(${ratings.score})::numeric, 2)::text`,
          cnt: sql<number>`COUNT(*)::int`,
        })
        .from(ratings)
        .where(eq(ratings.toolId, parsed.data.toolId));

      if (agg) {
        await tx
          .update(tools)
          .set({
            averageRating: agg.avg ?? "0.00",
            ratingCount: agg.cnt ?? 0,
            updatedAt: new Date(),
          })
          .where(eq(tools.id, parsed.data.toolId));
      }
    });

    return NextResponse.json({ ok: true, updated: !created }, { status: created ? 201 : 200 });
  } catch (err) {
    return errorResponse(err, "reviews");
  }
}
