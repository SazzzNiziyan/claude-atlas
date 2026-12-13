import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { errorResponse } from "@/lib/api-errors";
import { reportComment } from "@/lib/comment-reports";
import { limitUserAction } from "@/lib/rate-limit";

const reportSchema = z.object({
  commentId: z.string().uuid(),
  reason: z.string().min(3).max(500),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const limited = await limitUserAction(session.user.id, "report");
  if (limited) return limited;

  const parsed = reportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report payload" }, { status: 400 });
  }

  try {
    const outcome = await reportComment(session.user.id, parsed.data.commentId, parsed.data.reason);
    return NextResponse.json(outcome);
  } catch (err) {
    return errorResponse(err, "reports");
  }
}
