import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { GENAI_TIMEOUT_MS } from "@/lib/internal-service";

export const dynamic = "force-dynamic";

const DB_TIMEOUT_MS = 3_000;

/**
 * Health check (Render `healthCheckPath`).
 *   GET /api/health            readiness: 200 when the database answers, 503 otherwise
 *   GET /api/health?live=1     liveness: 200 as soon as the server is up (no I/O)
 * GenAI is optional (web-only deploys): it is probed only when GENAI_SERVICE_URL is
 * set, never makes the check fail, and its internal details are not exposed.
 */
export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get("live") === "1") {
    return NextResponse.json({ status: "ok", service: "claude-atlas-web" });
  }

  let dbOk = false;
  try {
    await Promise.race([
      db.execute(sql`SELECT 1`),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), DB_TIMEOUT_MS)),
    ]);
    dbOk = true;
  } catch {
    dbOk = false;
  }

  let genai: { configured: boolean; reachable?: boolean } = { configured: false };
  const genaiUrl = process.env.GENAI_SERVICE_URL;
  if (genaiUrl) {
    try {
      const res = await fetch(`${genaiUrl}/health`, {
        cache: "no-store",
        signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.health),
      });
      genai = { configured: true, reachable: res.ok };
    } catch {
      genai = { configured: true, reachable: false };
    }
  }

  return NextResponse.json(
    { status: dbOk ? "ok" : "degraded", service: "claude-atlas-web", databaseConnected: dbOk, genai },
    { status: dbOk ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
