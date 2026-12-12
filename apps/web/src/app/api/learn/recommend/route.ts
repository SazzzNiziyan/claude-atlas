import { NextResponse } from "next/server";
import { recommendCoursesForQuery } from "@/lib/course-recommender";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const level = searchParams.get("level") ?? undefined;

  if (!q) {
    return NextResponse.json(
      { error: "Provide a learning goal or topic query via ?q=..." },
      { status: 400 },
    );
  }

  const result = await recommendCoursesForQuery(q, { level });
  return NextResponse.json(result);
}
