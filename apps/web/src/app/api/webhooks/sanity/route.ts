import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { tutorialsMetadata } from "@/db/schema";
import { recordAuditLog } from "@/lib/rbac";
import { GENAI_TIMEOUT_MS, internalServiceToken } from "@/lib/internal-service";
import { errorResponse } from "@/lib/api-errors";
import { SANITY_SIGNATURE_HEADER, verifySanitySignature } from "@/lib/sanity-signature";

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


export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get(SANITY_SIGNATURE_HEADER);

  if (!verifySanitySignature(rawBody, signature, process.env.SANITY_WEBHOOK_SECRET)) {
    return NextResponse.json(
      { error: "Invalid or missing Sanity webhook signature." },
      { status: 401 },
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Webhook body is not valid JSON." }, { status: 400 });
  }

  const parsed = sanityWebhookSchema.safeParse(json);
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
    return errorResponse(err, "webhooks/sanity");
  }
}
