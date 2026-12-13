/**
 * Backwards-compatible health endpoint.
 *   GET /api/health          liveness (no database access) — same as /api/health/live
 *   GET /api/health?ready=1  readiness (checks PostgreSQL) — same as /api/health/ready
 */
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get("ready") === "1") {
    // Imported lazily so the default (liveness) path never loads the database module.
    const { checkReadiness } = await import("@/lib/health");
    const result = await checkReadiness();
    return NextResponse.json(result, {
      status: result.status === "ready" ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
  return NextResponse.json(
    { status: "ok", service: "claude-atlas-web" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
