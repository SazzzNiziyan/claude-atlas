import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { getClientIp } from "@/lib/client-ip";
import { GENAI_TIMEOUT_MS, internalServiceToken } from "@/lib/internal-service";

const bodySchema = z.object({
  query: z.string().min(2).max(8000),
  source_type_filter: z.string().nullable().optional(),
});

export async function POST(request: Request) {
  const session = await auth().catch(() => null);
  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query payload.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const genaiUrl = process.env.GENAI_SERVICE_URL ?? "http://localhost:8000";
  // Computed server-side only; the GenAI service no longer accepts a client-chosen key.
  const rateLimitKey = session?.user?.id
    ? `user:${session.user.id}`
    : `ip:${getClientIp(request.headers)}`;

  try {
    const upstream = await fetch(`${genaiUrl}/v1/assistant/query`, {
      signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.interactive),
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${internalServiceToken()}`,
      },
      body: JSON.stringify({
        query: parsed.data.query,
        user_id: session?.user?.id ?? null,
        rate_limit_key: rateLimitKey,
        source_type_filter: parsed.data.source_type_filter ?? null,
      }),
      cache: "no-store",
    });

    const data = await upstream.json().catch(() => ({}));
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      {
        error: "GENAI_SERVICE_UNAVAILABLE",
        detail: {
          message: `Could not connect to the FastAPI GenAI service at ${genaiUrl}. Start services/genai and configure ANTHROPIC_API_KEY and OPENAI_API_KEY.`,
        },
      },
      { status: 503 },
    );
  }
}
