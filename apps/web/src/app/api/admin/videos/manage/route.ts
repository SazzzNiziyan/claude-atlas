import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { videoTutorialLinks, videos } from "@/db/schema";
import { hasPermission, recordAuditLog } from "@/lib/rbac";
import { GENAI_TIMEOUT_MS, internalServiceToken } from "@/lib/internal-service";

const manageSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve"),
    videoId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("reject"),
    videoId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("archive"),
    videoId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("update"),
    videoId: z.string().uuid(),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
    whyUseful: z.string().min(5).max(1500).optional(),
  }),
  z.object({
    action: z.literal("recheck"),
    youtubeVideoId: z.string().min(6).max(32),
  }),
  z.object({
    action: z.literal("link_tutorial"),
    videoId: z.string().uuid(),
    tutorialMetadataId: z.string().uuid(),
  }),
]);

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (!hasPermission(session.user.permissions, "discovery:approve")) {
    return NextResponse.json({ error: "Forbidden: missing discovery:approve" }, { status: 403 });
  }

  const parsed = manageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid video management payload" }, { status: 400 });
  }

  try {
    const payload = parsed.data;
    if (payload.action === "approve") {
      await db
        .update(videos)
        .set({ reviewStatus: "approved", publicationStatus: "published", updatedAt: new Date() })
        .where(eq(videos.id, payload.videoId));
    } else if (payload.action === "reject") {
      await db
        .update(videos)
        .set({ reviewStatus: "rejected", publicationStatus: "archived", updatedAt: new Date() })
        .where(eq(videos.id, payload.videoId));
    } else if (payload.action === "archive") {
      await db
        .update(videos)
        .set({ publicationStatus: "archived", updatedAt: new Date() })
        .where(eq(videos.id, payload.videoId));
    } else if (payload.action === "update") {
      await db
        .update(videos)
        .set({
          ...(payload.difficulty ? { difficulty: payload.difficulty } : {}),
          ...(payload.whyUseful ? { whyUseful: payload.whyUseful } : {}),
          updatedAt: new Date(),
        })
        .where(eq(videos.id, payload.videoId));
    } else if (payload.action === "link_tutorial") {
      await db
        .insert(videoTutorialLinks)
        .values({
          videoId: payload.videoId,
          tutorialMetadataId: payload.tutorialMetadataId,
        })
        .onConflictDoNothing();
    } else if (payload.action === "recheck") {
      const genaiUrl = process.env.GENAI_SERVICE_URL ?? "http://localhost:8000";
      const internalToken = internalServiceToken();
      const res = await fetch(`${genaiUrl}/v1/videos/recheck`, {
      signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.admin),
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${internalToken}`,
        },
        body: JSON.stringify({
          youtube_url_or_id: payload.youtubeVideoId,
          checked_by_id: session.user.id,
        }),
      });
      const data = await res.json();
      await recordAuditLog({
        actorId: session.user.id,
        action: "video.availability_rechecked",
        resourceType: "video",
        resourceId: payload.youtubeVideoId,
        metadata: data,
      });
      return NextResponse.json(data, { status: res.status });
    }

    await recordAuditLog({
      actorId: session.user.id,
      action: `video.${payload.action}`,
      resourceType: "video",
      resourceId: payload.videoId,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database unavailable" },
      { status: 503 },
    );
  }
}
