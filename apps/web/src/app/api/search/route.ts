import { NextResponse } from "next/server";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";
import { listPublishedVideos, listVideoLearningPaths } from "@/lib/videos";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const scope = searchParams.get("scope") ?? "all";
  const difficulty = searchParams.get("difficulty") ?? "all";
  const origin = searchParams.get("origin") ?? "all";
  const toolType = searchParams.get("type") ?? "all";

  const [{ videos }, { tools, totalCount: toolsTotal }, { tutorials }, learningPaths] = await Promise.all([
    scope === "all" || scope === "videos"
      ? listPublishedVideos({ q, difficulty })
      : Promise.resolve({ videos: [] }),
    scope === "all" || scope === "tools"
      ? listPublishedTools({ q, difficulty, origin, toolType })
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
    tools: tools.slice(0, 60),
    tutorials: matchedTutorials,
    learningPaths: matchedPaths,
  });
}
