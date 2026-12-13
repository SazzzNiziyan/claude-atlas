import Link from "next/link";
import { Search } from "lucide-react";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { ToolCard } from "@/components/catalog/ToolCard";
import { RelatedContentSection } from "@/components/discovery/RelatedContentSection";
import { VideoCard } from "@/components/videos/VideoCard";
import { Badge, Card, Input, Select } from "@/components/ui/primitives";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";
import {
  listPublishedVideos,
  listVideoChannels,
  listVideoTopics,
  recommendVideosAndContentForQuery,
} from "@/lib/videos";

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

  const [
    hybridRec,
    { videos: rawVideos },
    { tools: rawTools, totalCount: rawToolsTotal },
    { tutorials: rawTutorials },
    topics,
    channels,
  ] = await Promise.all([
    q.trim()
      ? recommendVideosAndContentForQuery(q, { difficulty, topicSlug, channelId })
      : Promise.resolve(null),
    listPublishedVideos({ q, difficulty, topicSlug, channelId, sort }),
    listPublishedTools({ q, difficulty, origin, limit: 24 }),
    listTutorialsMetadata({ difficulty }),
    listVideoTopics(),
    listVideoChannels(),
  ]);

  const videos = hybridRec && hybridRec.videos.length > 0 ? hybridRec.videos : rawVideos;
  const tools = hybridRec && hybridRec.tools.length > 0 ? hybridRec.tools : rawTools;
  const toolsTotal = hybridRec && hybridRec.tools.length > 0 ? hybridRec.tools.length : rawToolsTotal;
  const filteredTutorials = hybridRec
    ? hybridRec.tutorials
    : q.trim()
      ? rawTutorials.filter(
          (t) =>
            t.title.toLowerCase().includes(q.toLowerCase()) ||
            t.summary.toLowerCase().includes(q.toLowerCase()),
        )
      : rawTutorials;
  const matchedPaths = hybridRec?.learningPaths ?? [];

  const showVideos = tab === "all" || tab === "videos";
  const showTools = tab === "all" || tab === "tools";
  const showTutorials = tab === "all" || tab === "tutorials";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Learn", href: "/learn" },
          { label: "YouTube Learning Hub", href: "/videos" },
          { label: "Unified Search" },
        ]}
        backLink={{ label: "Back to YouTube Learning Hub", href: "/videos" }}
        badge="Unified Learning Search"
        title="Search Videos, Tools, MCP Servers, Tutorials & Learning Paths"
        description="Query across verified YouTube masterclasses, tutorials, Skills, MCP servers, and structured learning paths in one place."
        sectionNav="learn"
      />

      <Card className="mt-6 p-5">
        <form className="grid gap-3 md:grid-cols-6" method="GET" role="search">
          <div className="relative md:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-subtle"
              aria-hidden="true"
            />
            <label htmlFor="global-search-input" className="sr-only">
              Search query
            </label>
            <Input
              id="global-search-input"
              name="q"
              defaultValue={q}
              placeholder="Search Claude Code, MCP, LangGraph, n8n..."
              className="pl-9"
            />
          </div>

          <Select name="tab" defaultValue={tab} aria-label="Scope">
            <option value="all">All Resources</option>
            <option value="videos">Videos Only</option>
            <option value="tools">Tools &amp; MCP Only</option>
            <option value="tutorials">Tutorials &amp; Paths</option>
          </Select>

          <Select name="topic" defaultValue={topicSlug} aria-label="Topic">
            <option value="all">All Topics</option>
            {topics.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </Select>

          <Select name="channel" defaultValue={channelId} aria-label="Creator">
            <option value="all">All Creators</option>
            {channels.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          <div className="flex gap-2">
            <Select name="difficulty" defaultValue={difficulty} aria-label="Difficulty" className="min-w-0 flex-1 px-2">
              <option value="all">Any Level</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </Select>
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-hover cursor-pointer"
            >
              Go
            </button>
          </div>
        </form>
      </Card>

      {showVideos && (
        <section className="mt-10">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            YouTube Videos ({videos.length})
          </h2>
          {videos.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No matching videos found.</p>
          ) : (
            <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              Plugins, Skills, MCP, Docs &amp; Courses ({toolsTotal})
            </h2>
            {toolsTotal > tools.length && (
              <Link
                href={`/discover${q ? `?q=${encodeURIComponent(q)}` : ""}`}
                className="text-xs font-medium text-accent-text hover:underline"
              >
                Browse all {toolsTotal} matching directory items &rarr;
              </Link>
            )}
          </div>
          {tools.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No matching tools found.</p>
          ) : (
            <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {tools.map((t) => (
                <ToolCard key={t.slug} tool={t} />
              ))}
            </div>
          )}
        </section>
      )}

      {showTutorials && (
        <section className="mt-12">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Written Tutorials &amp; Courses ({filteredTutorials.length})
          </h2>
          <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredTutorials.map((tut) => (
              <Link key={tut.slug} href={`/learn/${tut.slug}`} className="block">
                <Card variant="interactive" className="h-full p-5">
                  <Badge tone="neutral">{tut.contentType.replace("_", " ")}</Badge>
                  <h3 className="font-editorial mt-3 text-lg font-semibold text-ink">
                    {tut.title}
                  </h3>
                  <p className="mt-2 text-xs text-ink-muted">{tut.summary}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
      {tab === "all" && matchedPaths.length > 0 && (
        <div className="mt-12">
          <RelatedContentSection
            title="Recommended Learning Paths"
            learningPaths={matchedPaths}
          />
        </div>
      )}
    </div>
  );
}
