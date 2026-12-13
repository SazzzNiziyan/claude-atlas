import { NextResponse } from "next/server";
import { checkReadiness } from "@/lib/health";

export const dynamic = "force-dynamic";

/**
 * Readiness: can this instance serve real pages? Checks PostgreSQL (the only
 * essential dependency of the web app). Runs only when requested — do NOT point
 * uptime monitors or Render's health check here, or Neon's compute stays awake.
 */
export async function GET() {
  const result = await checkReadiness();
  return NextResponse.json(result, {
    status: result.status === "ready" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
