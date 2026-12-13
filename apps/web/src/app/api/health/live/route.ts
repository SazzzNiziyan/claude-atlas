/**
 * Liveness: "is the Next.js server running?" — for UptimeRobot and Render's health check.
 *
 * Deliberately imports nothing from the database layer and performs no I/O, so
 * monitoring never opens a PostgreSQL connection or wakes a suspended Neon compute.
 * Public, unauthenticated, and returns no configuration or error details.
 */
export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store", "Content-Type": "application/json" };
const BODY = JSON.stringify({ status: "ok", service: "claude-atlas-web" });

export function GET() {
  return new Response(BODY, { status: 200, headers: HEADERS });
}

export function HEAD() {
  return new Response(null, { status: 200, headers: HEADERS });
}
