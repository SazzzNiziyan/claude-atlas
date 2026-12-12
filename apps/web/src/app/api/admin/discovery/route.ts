import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { discoveryRuns } from "@/db/schema";
import { hasPermission, recordAuditLog } from "@/lib/rbac";
import { GENAI_TIMEOUT_MS, internalServiceToken } from "@/lib/internal-service";

const discoverySchema = z.object({
  query: z.string().min(2).max(200),
  candidateUrl: z.string().url(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (!hasPermission(session.user.permissions, "discovery:trigger")) {
    return NextResponse.json({ error: "Forbidden: missing discovery:trigger" }, { status: 403 });
  }

  const parsed = discoverySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid discovery request" }, { status: 400 });
  }

  const genaiUrl = process.env.GENAI_SERVICE_URL ?? "http://localhost:8000";
  const internalToken = internalServiceToken();

  try {
    const upstream = await fetch(`${genaiUrl}/v1/discovery/run`, {
      signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.admin),
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${internalToken}`,
      },
      body: JSON.stringify({
        query: parsed.data.query,
        candidate_url: parsed.data.candidateUrl,
        triggered_by_id: session.user.id,
      }),
    });

    const data = await upstream.json();
    if (upstream.ok && data.thread_id) {
      await db
        .insert(discoveryRuns)
        .values({
          triggeredById: session.user.id,
          query: parsed.data.query,
          threadId: data.thread_id,
          status: data.status === "awaiting_approval" ? "awaiting_approval" : "failed",
          discoveredCount: data.prepared_listing ? 1 : 0,
          errorMessage: data.error ?? null,
        })
        .onConflictDoNothing();
    }

    await recordAuditLog({
      actorId: session.user.id,
      action: "discovery.triggered",
      resourceType: "discovery_run",
      resourceId: data.thread_id ?? "unknown",
      metadata: { candidateUrl: parsed.data.candidateUrl },
    });

    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { error: `Could not reach GenAI discovery service at ${genaiUrl}` },
      { status: 503 },
    );
  }
}
