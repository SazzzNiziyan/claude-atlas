import { sql } from "drizzle-orm";
import { db } from "@/db";

/** Long enough for a Neon Free compute to resume from suspension (usually well under 5 s). */
export const DB_READY_TIMEOUT_MS = 8_000;

export interface ReadinessResult {
  status: "ready" | "not_ready";
  service: "claude-atlas-web";
  checks: { database: { ok: boolean; latencyMs: number | null; error?: "timeout" | "unavailable" } };
  optional: { genai: { configured: boolean } };
}

/**
 * Readiness of the web app's essential dependency (PostgreSQL). Optional services
 * (GenAI, Redis, Sanity) are not contacted: the web app degrades gracefully without
 * them, and probing them would add latency and load. Error details are never exposed.
 */
export async function checkReadiness(timeoutMs = DB_READY_TIMEOUT_MS): Promise<ReadinessResult> {
  const started = Date.now();
  let database: ReadinessResult["checks"]["database"];
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      db.execute(sql`SELECT 1`),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
      }),
    ]);
    database = { ok: true, latencyMs: Date.now() - started };
  } catch (err) {
    database = {
      ok: false,
      latencyMs: null,
      error: err instanceof Error && err.message === "timeout" ? "timeout" : "unavailable",
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
  return {
    status: database.ok ? "ready" : "not_ready",
    service: "claude-atlas-web",
    checks: { database },
    optional: { genai: { configured: Boolean(process.env.GENAI_SERVICE_URL) } },
  };
}
