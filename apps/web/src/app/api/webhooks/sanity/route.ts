import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { tutorialsMetadata } from "@/db/schema";
import { recordAuditLog } from "@/lib/rbac";
import { GENAI_TIMEOUT_MS, internalServiceToken } from "@/lib/internal-service";

const sanityWebhookSchema = z.object({
  _id: z.string().min(1),
  _type: z.enum([
    "tutorial",
    "article",
    "course",
    "learningPath",
    "guide",
    "creativeWorkflow",
  ]),
  _rev: z.string().optional(),
  slug: z.object({ current: z.string().min(1) }),
  title: z.string().min(1),
  summary: z.string().default(""),
  module: z
    .enum([
      "discovery",
      "education",
      "creative_studio",
      "development",
      "automation",
      "mastery",
    ])
    .default("education"),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  estimatedMinutes: z.number().int().min(1).max(600).default(20),
  plainTextBody: z.string().optional(),
});

const TYPE_MAP: Record<
  z.infer<typeof sanityWebhookSchema>["_type"],
  "tutorial" | "article" | "course" | "learning_path" | "guide" | "creative_workflow"
> = {
  tutorial: "tutorial",
  article: "article",
  course: "course",
  learningPath: "learning_path",
  guide: "guide",
  creativeWorkflow: "creative_workflow",
};

function verifyWebhookSignature(rawBody: string, headerSig: string | null): boolean {
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  if (!secret || !headerSig) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const cleanHeader = headerSig.replace(/^sha256=/, "").trim();
  const a = Buffer.from(expected, "utf-8");
  const b = Buffer.from(cleanHeader, "utf-8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature =
    request.headers.get("sanity-webhook-signature") ??
    request.headers.get("x-sanity-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid or missing Sanity webhook signature." },
      { status: 401 },
    );
  }

  const parsed = sanityWebhookSchema.safeParse(JSON.parse(rawBody || "{}"));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid Sanity document payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const doc = parsed.data;
  try {
    await db
      .insert(tutorialsMetadata)
      .values({
        slug: doc.slug.current,
        sanityDocumentId: doc._id,
        sanityRevision: doc._rev ?? null,
        contentType: TYPE_MAP[doc._type],
        module: doc.module,
        title: doc.title,
        summary: doc.summary || doc.title,
        difficulty: doc.difficulty,
        estimatedMinutes: doc.estimatedMinutes,
        publishedAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: tutorialsMetadata.sanityDocumentId,
        set: {
          slug: doc.slug.current,
          sanityRevision: doc._rev ?? null,
          title: doc.title,
          summary: doc.summary || doc.title,
          difficulty: doc.difficulty,
          estimatedMinutes: doc.estimatedMinutes,
          updatedAt: new Date(),
        },
      });

    if (doc.plainTextBody && doc.plainTextBody.length >= 20) {
      const genaiUrl = process.env.GENAI_SERVICE_URL ?? "http://localhost:8000";
      const internalToken =
        internalServiceToken();
      await fetch(`${genaiUrl}/v1/rag/ingest`, {
      signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.admin),
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${internalToken}`,
        },
        body: JSON.stringify({
          source_type: "sanity_tutorial",
          external_id: doc._id,
          slug: doc.slug.current,
          title: doc.title,
          source_url: `${process.env.AUTH_URL ?? "https://claudeatlas.local"}/learn/${doc.slug.current}`,
          content: `${doc.title}\n\n${doc.summary}\n\n${doc.plainTextBody}`,
          is_approved: true,
        }),
      }).catch(() => null);
    }

    await recordAuditLog({
      action: "sanity.webhook_synced",
      resourceType: "tutorials_metadata",
      resourceId: doc._id,
      metadata: { slug: doc.slug.current, contentType: doc._type },
    });

    return NextResponse.json({ synced: true, slug: doc.slug.current });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database unavailable" },
      { status: 503 },
    );
  }
}
