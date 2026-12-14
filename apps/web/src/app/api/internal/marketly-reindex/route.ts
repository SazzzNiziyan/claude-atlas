import { NextResponse } from "next/server";
import { pgClient } from "@/db";
import { errorResponse } from "@/lib/api-errors";
import { verifyInternalBearer } from "@/lib/internal-auth";
import { clearMarketlyCache } from "@/lib/marketly/directory";
import { reindexMarketly } from "@/lib/marketly/reindex";

/** Called by the GenAI worker after a catalogue sync (service-to-service only). */
export async function POST(request: Request) {
  if (!verifyInternalBearer(request)) {
    return NextResponse.json({ error: "Invalid or missing internal service token." }, { status: 401 });
  }
  try {
    const stats = await reindexMarketly(pgClient);
    await clearMarketlyCache();
    return NextResponse.json({ ok: true, ...stats });
  } catch (err) {
    return errorResponse(err, "internal/marketly-reindex");
  }
}
