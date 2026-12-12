import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { userVideoBookmarks } from "@/db/schema";

const schema = z.object({ videoId: z.string().uuid() });

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid videoId" }, { status: 400 });
  }

  try {
    const existing = await db
      .select({ id: userVideoBookmarks.id })
      .from(userVideoBookmarks)
      .where(
        and(
          eq(userVideoBookmarks.userId, session.user.id),
          eq(userVideoBookmarks.videoId, parsed.data.videoId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      await db.delete(userVideoBookmarks).where(eq(userVideoBookmarks.id, existing[0].id));
      return NextResponse.json({ bookmarked: false });
    }

    await db.insert(userVideoBookmarks).values({
      userId: session.user.id,
      videoId: parsed.data.videoId,
    });
    return NextResponse.json({ bookmarked: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database unavailable" },
      { status: 503 },
    );
  }
}
