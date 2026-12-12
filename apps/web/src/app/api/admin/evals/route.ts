import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { hasPermission, recordAuditLog } from "@/lib/rbac";
import { GENAI_TIMEOUT_MS, internalServiceToken } from "@/lib/internal-service";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (!hasPermission(session.user.permissions, "admin:evals")) {
    return NextResponse.json({ error: "Forbidden: missing admin:evals" }, { status: 403 });
  }

  const genaiUrl = process.env.GENAI_SERVICE_URL ?? "http://localhost:8000";
  const internalToken = internalServiceToken();

  try {
    const upstream = await fetch(`${genaiUrl}/v1/evals/run?persist=true`, {
      signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.admin),
      method: "POST",
      headers: { Authorization: `Bearer ${internalToken}` },
      cache: "no-store",
    });
    const data = await upstream.json();

    await recordAuditLog({
      actorId: session.user.id,
      action: "evals.executed",
      resourceType: "evaluations",
      resourceId: "reproducible_baseline_v1",
      metadata: { passed: data.passed, total: data.total },
    });

    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { error: `GenAI evaluation service unreachable at ${genaiUrl}` },
      { status: 503 },
    );
  }
}
