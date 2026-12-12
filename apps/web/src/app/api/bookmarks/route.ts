import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { bookmarks, tools } from "@/db/schema";

const bookmarkSchema = z.discriminatedUnion("targetType", [
  z.object({ targetType: z.literal("tool"), toolId: z.string().uuid() }),
  z.object({ targetType: z.literal("tutorial"), tutorialMetadataId: z.string().uuid() }),
]);

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const parsed = bookmarkSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid bookmark payload" }, { status: 400 });
  }

  try {
    if (parsed.data.targetType === "tool") {
      const existing = await db
        .select()
        .from(bookmarks)
        .where(
          and(
            eq(bookmarks.userId, session.user.id),
            eq(bookmarks.toolId, parsed.data.toolId),
          ),
        )
        .limit(1);

      if (existing.length > 0) {
        await db.delete(bookmarks).where(eq(bookmarks.id, existing[0].id));
        await db
          .update(tools)
          .set({ bookmarkCount: sql`GREATEST(0, ${tools.bookmarkCount} - 1)` })
          .where(eq(tools.id, parsed.data.toolId));
        return NextResponse.json({ bookmarked: false });
      }

      await db.insert(bookmarks).values({
        userId: session.user.id,
        targetType: "tool",
        toolId: parsed.data.toolId,
      });
      await db
        .update(tools)
        .set({ bookmarkCount: sql`${tools.bookmarkCount} + 1` })
        .where(eq(tools.id, parsed.data.toolId));
      return NextResponse.json({ bookmarked: true });
    }

    const existing = await db
      .select()
      .from(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, session.user.id),
          eq(bookmarks.tutorialMetadataId, parsed.data.tutorialMetadataId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      await db.delete(bookmarks).where(eq(bookmarks.id, existing[0].id));
      return NextResponse.json({ bookmarked: false });
    }

    await db.insert(bookmarks).values({
      userId: session.user.id,
      targetType: "tutorial",
      tutorialMetadataId: parsed.data.tutorialMetadataId,
    });
    return NextResponse.json({ bookmarked: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database unavailable" },
      { status: 503 },
    );
  }
}
