import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { getClientIp } from "@/lib/client-ip";
import { GENAI_TIMEOUT_MS, internalServiceToken } from "@/lib/internal-service";

const VALID_SOURCE_FILTERS = new Set([
  "tool_entry",
  "sanity_tutorial",
  "youtube_video",
  "workflow",
  "official_doc",
]);

const bodySchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, "Please enter at least 2 characters for your question.")
    .max(8000, "Query exceeds maximum length of 8000 characters."),
  source_type_filter: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((val) => (val && VALID_SOURCE_FILTERS.has(val) ? val : null)),
});

export async function POST(request: Request) {
  const session = await auth().catch(() => null);
  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid query payload.";
    return NextResponse.json(
      {
        error: "INVALID_QUERY_PAYLOAD",
        detail: { message: firstIssue },
        details: parsed.error.flatten(),
      },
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
          message: `Could not connect to the FastAPI GenAI service at ${genaiUrl}. Verify the Render GenAI service and its OPENROUTER_API_KEY, GEMINI_API_KEY, DATABASE_URL, and shared INTERNAL_SERVICE_TOKEN configuration.`,
        },
      },
      { status: 503 },
    );
  }
}
