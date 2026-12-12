import { NextResponse } from "next/server";
import { listPublishedTools, listTutorialsMetadata, MAX_SEARCH_QUERY_LENGTH } from "@/lib/catalog";
import { listPublishedVideos, listVideoLearningPaths } from "@/lib/videos";

const SEARCH_TOOL_LIMIT = 60;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, MAX_SEARCH_QUERY_LENGTH);
  const scope = searchParams.get("scope") ?? "all";
  const difficulty = searchParams.get("difficulty") ?? "all";
  const origin = searchParams.get("origin") ?? "all";
  const toolType = searchParams.get("type") ?? "all";

  const [{ videos }, { tools, totalCount: toolsTotal }, { tutorials }, learningPaths] = await Promise.all([
    scope === "all" || scope === "videos"
      ? listPublishedVideos({ q, difficulty, limit: SEARCH_TOOL_LIMIT })
      : Promise.resolve({ videos: [] }),
    scope === "all" || scope === "tools"
      ? listPublishedTools({ q, difficulty, origin, toolType, limit: SEARCH_TOOL_LIMIT })
      : Promise.resolve({ tools: [], totalCount: 0 }),
    scope === "all" || scope === "tutorials"
      ? listTutorialsMetadata({ difficulty })
      : Promise.resolve({ tutorials: [] }),
    scope === "all" || scope === "paths"
      ? listVideoLearningPaths()
      : Promise.resolve([]),
  ]);

  const qLower = q.trim().toLowerCase();
  const matchedTutorials = qLower
    ? tutorials.filter(
        (t) =>
          t.title.toLowerCase().includes(qLower) ||
          t.summary.toLowerCase().includes(qLower),
      )
    : tutorials;
  const matchedPaths = qLower
    ? learningPaths.filter(
        (p) =>
          p.title.toLowerCase().includes(qLower) ||
          p.summary.toLowerCase().includes(qLower),
      )
    : learningPaths;

  return NextResponse.json({
    query: q,
    scope,
    counts: {
      videos: videos.length,
      tools: toolsTotal,
      tutorials: matchedTutorials.length,
      learningPaths: matchedPaths.length,
    },
    videos,
    tools,
    tutorials: matchedTutorials,
    learningPaths: matchedPaths,
  });
}
