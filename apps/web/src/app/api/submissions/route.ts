import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { reviewQueues, submissions } from "@/db/schema";
import { hasPermission, recordAuditLog } from "@/lib/rbac";
import { slugify } from "@/lib/utils";
import { errorResponse } from "@/lib/api-errors";
import { limitUserAction } from "@/lib/rate-limit";

const submissionSchema = z.object({
  submissionType: z.enum(["skill", "plugin", "mcp", "connector", "agent", "workflow"]),
  title: z.string().min(3).max(120),
  tagline: z.string().min(10).max(200),
  description: z.string().min(25).max(5000),
  sourceUrl: z.string().url().refine((u) => u.startsWith("https://"), {
    message: "Source URL must use HTTPS.",
  }),
  categorySlug: z.string().min(2).max(80).default("mcp-servers"),
  pricingModel: z.enum(["free", "open_source", "freemium", "paid"]).default("open_source"),
  installCommand: z.string().max(400).optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const limited = await limitUserAction(session.user.id, "submission");
  if (limited) return limited;
  if (!hasPermission(session.user.permissions, "tool:submit")) {
    return NextResponse.json({ error: "Missing tool:submit permission" }, { status: 403 });
  }

  const parsed = submissionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const proposedSlug = slugify(parsed.data.title);
  try {
    const [created] = await db
      .insert(submissions)
      .values({
        submitterId: session.user.id,
        submissionType: parsed.data.submissionType,
        title: parsed.data.title.trim(),
        proposedSlug,
        sourceUrl: parsed.data.sourceUrl,
        payload: parsed.data,
        status: "pending",
      })
      .returning();

    await db.insert(reviewQueues).values({
      submissionId: created.id,
      queueType: "community_submission",
      candidateTitle: created.title,
      candidatePayload: parsed.data,
      evidence: { sourceUrl: parsed.data.sourceUrl, submitterId: session.user.id },
      status: "pending",
    });

    await recordAuditLog({
      actorId: session.user.id,
      action: "submission.created",
      resourceType: "submission",
      resourceId: created.id,
      metadata: { proposedSlug },
    });

    return NextResponse.json({ submission: created }, { status: 201 });
  } catch (err) {
    return errorResponse(err, "submissions");
  }
}
