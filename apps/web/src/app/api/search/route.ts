import { NextResponse } from "next/server";
import {
  executeGlobalSearch,
  type GlobalSearchCategory,
} from "@/lib/global-search";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const category = (searchParams.get("category") ??
    searchParams.get("scope") ??
    "all") as GlobalSearchCategory;
  const difficulty = searchParams.get("difficulty") ?? "all";
  const origin = searchParams.get("origin") ?? "all";
  const toolType = searchParams.get("type") ?? "all";

  const result = await executeGlobalSearch({
    q,
    category,
    difficulty,
    origin,
    toolType,
    limit: 60,
  });

  return NextResponse.json({
    query: result.query,
    scope: result.category,
    category: result.category,
    totalCount: result.totalCount,
    counts: result.counts,
    groups: result.groups,
    videos: result.videos,
    tools: result.tools,
    tutorials: result.tutorials,
    learningPaths: result.learningPaths,
  });
}
