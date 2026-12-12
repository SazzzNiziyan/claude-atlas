import Link from "next/link";
import { Search } from "lucide-react";
import { ToolCard } from "@/components/catalog/ToolCard";
import { VideoCard } from "@/components/videos/VideoCard";
import { Badge, Card, Input } from "@/components/ui/primitives";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";
import { listPublishedVideos, listVideoChannels, listVideoTopics } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function VideoAndGlobalSearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    tab?: string;
    difficulty?: string;
    topic?: string;
    channel?: string;
    origin?: string;
    sort?: "popular" | "recent";
  }>;
}) {
  const params = await searchParams;
  const q = params.q ?? "";
  const tab = params.tab ?? "all";
  const difficulty = params.difficulty ?? "all";
  const topicSlug = params.topic ?? "all";
  const channelId = params.channel ?? "all";
  const origin = params.origin ?? "all";
  const sort = params.sort ?? "popular";

  const [{ videos }, { tools, totalCount: toolsTotal }, { tutorials }, topics, channels] = await Promise.all([
    listPublishedVideos({ q, difficulty, topicSlug, channelId, sort }),
    listPublishedTools({ q, difficulty, origin, limit: 24 }),
    listTutorialsMetadata({ difficulty }),
    listVideoTopics(),
    listVideoChannels(),
  ]);

  const filteredTutorials = q.trim()
    ? tutorials.filter(
        (t) =>
          t.title.toLowerCase().includes(q.toLowerCase()) ||
          t.summary.toLowerCase().includes(q.toLowerCase()),
      )
    : tutorials;

  const showVideos = tab === "all" || tab === "videos";
  const showTools = tab === "all" || tab === "tools";
  const showTutorials = tab === "all" || tab === "tutorials";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/videos" className="text-xs font-medium text-[#C2593F] hover:underline">
        &larr; Back to Video Learning Hub
      </Link>
      <div className="mt-4 border-b border-[#E5DEC9] pb-6">
        <Badge tone="terracotta">Unified Search</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-[#1A1918]">
          Search Videos, Tools, MCP Servers, Tutorials &amp; Learning Paths
        </h1>
      </div>

      <Card className="mt-6 p-5">
        <form className="grid gap-3 md:grid-cols-6" method="GET">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#8A8378]" />
            <Input
              name="q"
              defaultValue={q}
              placeholder="Search Claude Code, MCP, LangGraph, n8n..."
              className="pl-9"
            />
          </div>

          <select
            name="tab"
            defaultValue={tab}
            aria-label="Scope"
            className="h-10 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm"
          >
            <option value="all">All Resources</option>
            <option value="videos">Videos Only</option>
            <option value="tools">Tools &amp; MCP Only</option>
            <option value="tutorials">Tutorials &amp; Paths</option>
          </select>

          <select
            name="topic"
            defaultValue={topicSlug}
            aria-label="Topic"
            className="h-10 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm"
          >
            <option value="all">All Topics</option>
            {topics.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            name="channel"
            defaultValue={channelId}
            aria-label="Creator"
            className="h-10 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm"
          >
            <option value="all">All Creators</option>
            {channels.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              name="difficulty"
              defaultValue={difficulty}
              aria-label="Difficulty"
              className="h-10 flex-1 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-2 text-sm"
            >
              <option value="all">Any Level</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#C2593F] px-4 text-sm font-medium text-white hover:bg-[#A74730] cursor-pointer"
            >
              Go
            </button>
          </div>
        </form>
      </Card>

      {showVideos && (
        <section className="mt-10">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
            YouTube Videos ({videos.length})
          </h2>
          {videos.length === 0 ? (
            <p className="mt-3 text-sm text-[#5E5A54]">No matching videos found.</p>
          ) : (
            <div className="mt-4 grid gap-6 md:grid-cols-3">
              {videos.map((v) => (
                <VideoCard key={v.youtubeVideoId} video={v} />
              ))}
            </div>
          )}
        </section>
      )}

      {showTools && (
        <section className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
              Plugins, Skills, MCP, Docs &amp; Courses ({toolsTotal})
            </h2>
            {toolsTotal > tools.length && (
              <Link
                href={`/discover${q ? `?q=${encodeURIComponent(q)}` : ""}`}
                className="text-xs font-medium text-[#C2593F] hover:underline"
              >
                Browse all {toolsTotal} matching directory items &rarr;
              </Link>
            )}
          </div>
          {tools.length === 0 ? (
            <p className="mt-3 text-sm text-[#5E5A54]">No matching tools found.</p>
          ) : (
            <div className="mt-4 grid gap-6 md:grid-cols-3">
              {tools.map((t) => (
                <ToolCard key={t.slug} tool={t} />
              ))}
            </div>
          )}
        </section>
      )}

      {showTutorials && (
        <section className="mt-12">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
            Written Tutorials &amp; Courses ({filteredTutorials.length})
          </h2>
          <div className="mt-4 grid gap-5 md:grid-cols-3">
            {filteredTutorials.map((tut) => (
              <Link key={tut.slug} href={`/learn/${tut.slug}`} className="block">
                <Card className="h-full p-5 hover:border-[#C2593F]/60">
                  <Badge tone="neutral">{tut.contentType.replace("_", " ")}</Badge>
                  <h3 className="font-editorial mt-3 text-lg font-semibold text-[#1A1918]">
                    {tut.title}
                  </h3>
                  <p className="mt-2 text-xs text-[#5E5A54]">{tut.summary}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
