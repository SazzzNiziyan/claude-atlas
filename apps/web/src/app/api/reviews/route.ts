import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { ratings, reviews, tools } from "@/db/schema";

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

  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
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

      await tx.insert(reviews).values({
        userId: session.user.id,
        toolId: parsed.data.toolId,
        title: parsed.data.title.trim(),
        body: parsed.data.body.trim(),
        pros: parsed.data.pros?.trim() ?? null,
        cons: parsed.data.cons?.trim() ?? null,
      });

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

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database unavailable" },
      { status: 503 },
    );
  }
}
