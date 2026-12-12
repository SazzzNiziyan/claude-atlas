import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { blogArticles, socialPulsePosts } from "@/db/schema";
import { errorResponse } from "@/lib/api-errors";
import { isValidPublicHttpUrl, listPublishedArticles } from "@/lib/blog";
import { isSafeSocialPostUrl } from "@/lib/pulse";
import { hasPermission, recordAuditLog } from "@/lib/rbac";

const editorialActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve_article"),
    slug: z.string().min(2).max(160),
  }),
  z.object({
    action: z.literal("reject_article"),
    slug: z.string().min(2).max(160),
  }),
  z.object({
    action: z.literal("approve_pulse"),
    slug: z.string().min(2).max(160),
  }),
  z.object({
    action: z.literal("reject_pulse"),
    slug: z.string().min(2).max(160),
  }),
  z.object({
    action: z.literal("validate_seo"),
  }),
]);

export async function POST(request: Request) {
  const session = await auth().catch(() => null);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (!hasPermission(session.user.permissions, "discovery:approve")) {
    return NextResponse.json({ error: "Forbidden: missing discovery:approve" }, { status: 403 });
  }

  const parsed = editorialActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid editorial action payload" }, { status: 400 });
  }

  try {
    const data = parsed.data;
    if (data.action === "validate_seo") {
      const articles = await listPublishedArticles({ limit: 100 });
      const issues = articles.filter(
        (a) =>
          !a.title ||
          !a.seoDescription ||
          a.seoDescription.length < 40 ||
          (a.canonicalSourceUrl && !isValidPublicHttpUrl(a.canonicalSourceUrl)),
      );
      return NextResponse.json({
        status: "ok",
        checkedArticles: articles.length,
        issueCount: issues.length,
        issues: issues.map((i) => i.slug),
      });
    }

    if (data.action === "approve_article" || data.action === "reject_article") {
      const status = data.action === "approve_article" ? "published" : "rejected";
      await db
        .update(blogArticles)
        .set({
          editorialStatus: status,
          publishedAt: status === "published" ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(blogArticles.slug, data.slug));

      await recordAuditLog({
        actorId: session.user.id,
        action: data.action,
        resourceType: "blog_article",
        resourceId: data.slug,
      });
      return NextResponse.json({ status: "updated", editorialStatus: status });
    }

    if (data.action === "approve_pulse" || data.action === "reject_pulse") {
      const status = data.action === "approve_pulse" ? "approved" : "rejected";
      const [existing] = await db
        .select({ originalUrl: socialPulsePosts.originalUrl })
        .from(socialPulsePosts)
        .where(eq(socialPulsePosts.slug, data.slug))
        .limit(1);

      if (existing && status === "approved" && !isSafeSocialPostUrl(existing.originalUrl)) {
        return NextResponse.json({ error: "Unsafe social URL blocked" }, { status: 400 });
      }

      await db
        .update(socialPulsePosts)
        .set({ moderationStatus: status })
        .where(eq(socialPulsePosts.slug, data.slug));

      await recordAuditLog({
        actorId: session.user.id,
        action: data.action,
        resourceType: "social_pulse_post",
        resourceId: data.slug,
      });
      return NextResponse.json({ status: "updated", moderationStatus: status });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    return errorResponse(err, "admin/editorial");
  }
}
