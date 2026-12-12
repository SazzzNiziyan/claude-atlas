import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export async function GET() {
  let dbOk = false;
  try {
    await db.execute(sql`SELECT 1`);
    dbOk = true;
  } catch {
    dbOk = false;
  }

  let genaiStatus: Record<string, unknown> = { reachable: false };
  const genaiUrl = process.env.GENAI_SERVICE_URL ?? "http://localhost:8000";
  try {
    const res = await fetch(`${genaiUrl}/health`, { cache: "no-store" });
    if (res.ok) {
      genaiStatus = { reachable: true, ...(await res.json()) };
    }
  } catch {
    genaiStatus = { reachable: false };
  }

  return NextResponse.json({
    status: "ok",
    service: "claude-atlas-web",
    databaseConnected: dbOk,
    genai: genaiStatus,
  });
}
