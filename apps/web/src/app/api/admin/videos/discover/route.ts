import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { hasPermission, recordAuditLog } from "@/lib/rbac";
import { GENAI_TIMEOUT_MS, internalServiceToken } from "@/lib/internal-service";

const discoverSchema = z.object({
  query: z.string().max(250).default(""),
  youtubeUrl: z.string().url().optional().or(z.literal("")),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (!hasPermission(session.user.permissions, "discovery:trigger")) {
    return NextResponse.json({ error: "Forbidden: missing discovery:trigger" }, { status: 403 });
  }

  const parsed = discoverSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || (!parsed.data.query.trim() && !parsed.data.youtubeUrl)) {
    return NextResponse.json(
      { error: "Provide a discovery query or a valid HTTPS YouTube URL." },
      { status: 400 },
    );
  }

  const genaiUrl = process.env.GENAI_SERVICE_URL ?? "http://localhost:8000";
  const internalToken = internalServiceToken();

  try {
    const upstream = await fetch(`${genaiUrl}/v1/videos/discover`, {
      signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.admin),
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${internalToken}`,
      },
      body: JSON.stringify({
        query: parsed.data.query,
        youtube_url: parsed.data.youtubeUrl || null,
        triggered_by_id: session.user.id,
        persist: true,
      }),
    });

    const data = await upstream.json();
    await recordAuditLog({
      actorId: session.user.id,
      action: "video_discovery.triggered",
      resourceType: "video_discovery_run",
      resourceId: parsed.data.youtubeUrl || parsed.data.query,
      metadata: { discovered: data.discovered_count ?? 0, provider: data.provider },
    });

    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { error: `GenAI YouTube discovery service unreachable at ${genaiUrl}` },
      { status: 503 },
    );
  }
}
