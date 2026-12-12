import Link from "next/link";
import { ArrowRight, BookOpen, ListVideo, PlayCircle, Search, ShieldCheck, Users } from "lucide-react";
import { VideoCard } from "@/components/videos/VideoCard";
import { Badge, Card } from "@/components/ui/primitives";
import {
  listPublishedVideos,
  listVideoLearningPaths,
  listVideoPlaylists,
  listVideoTopics,
} from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function VideosHubPage() {
  const [{ videos, dbConnected }, topics, playlists, learningPaths] = await Promise.all([
    listPublishedVideos({ sort: "popular" }),
    listVideoTopics(),
    listVideoPlaylists(),
    listVideoLearningPaths(),
  ]);

  const featured = videos.filter((v) => v.isFeatured).slice(0, 3);
  const recent = [...videos]
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
    .slice(0, 3);
  const popular = [...videos].sort((a, b) => b.popularityScore - a.popularityScore).slice(0, 3);
  const beginner = videos.filter((v) => v.difficulty === "beginner").slice(0, 3);
  const advanced = videos.filter((v) => v.difficulty === "advanced").slice(0, 3);
  const officialAnthropic = videos
    .filter((v) => v.isOfficial && v.channelName.toLowerCase().includes("anthropic"))
    .slice(0, 3);
  const communityRecommended = videos
    .filter((v) => !v.channelName.toLowerCase().includes("anthropic"))
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Editorial Header */}
      <section className="rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-8 sm:p-10">
        <Badge tone="terracotta">Video Learning Hub</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-[#1A1918] sm:text-5xl">
          Curated YouTube Masterclasses, Technical Workshops &amp; Video Paths
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#5E5A54]">
          Discover verified Anthropic, LangChain, n8n, and community engineering videos—cross-checked
          against official documentation and paired with written tutorials and hands-on tools.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/videos/search"
            className="inline-flex items-center gap-2 rounded-lg bg-[#C2593F] px-4 py-2 text-sm font-medium text-white hover:bg-[#A74730]"
          >
            <Search className="h-4 w-4" />
            Search Videos &amp; Catalog
          </Link>
          <Link
            href="/videos/learning-paths"
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F4] px-4 py-2 text-sm font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
          >
            <BookOpen className="h-4 w-4 text-[#C2593F]" />
            Video Learning Paths
          </Link>
          <Link
            href="/videos/topics"
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F4] px-4 py-2 text-sm font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
          >
            Browse Topics
          </Link>
          <Link
            href="/videos/creators"
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F4] px-4 py-2 text-sm font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
          >
            <Users className="h-4 w-4 text-[#C2593F]" />
            Creators
          </Link>
          <Link
            href="/videos/playlists"
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F4] px-4 py-2 text-sm font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
          >
            <ListVideo className="h-4 w-4 text-[#C2593F]" />
            Playlists
          </Link>
        </div>

        {!dbConnected && (
          <p className="mt-5 rounded-lg border border-[#F0DCB4] bg-[#FDF5E6] px-4 py-2 text-xs text-[#8B5A12]">
            Database offline: displaying verified oEmbed/Atom RSS reference video catalog.
          </p>
        )}
      </section>

      {/* 1. Featured Videos */}
      <section className="mt-12">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
              1. Featured Videos
            </h2>
            <p className="text-xs text-[#5E5A54]">Editor-verified foundational masterclasses and workshops.</p>
          </div>
          <Link href="/videos/search?tab=videos" className="text-xs font-medium text-[#C2593F] hover:underline">
            Browse all ({videos.length}) &rarr;
          </Link>
        </div>
        <div className="mt-4 grid gap-6 md:grid-cols-3">
          {featured.map((v) => (
            <VideoCard key={v.youtubeVideoId} video={v} />
          ))}
        </div>
      </section>

      {/* 2. Recently Added & 3. Popular Learning Videos */}
      <section className="mt-12 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
            2. Recently Added
          </h2>
          <div className="mt-4 space-y-3">
            {recent.map((v) => (
              <Link key={v.slug} href={`/videos/${v.slug}`} className="block">
                <Card className="flex items-center gap-4 p-4 hover:border-[#C2593F]/60">
                  <PlayCircle className="h-8 w-8 shrink-0 text-[#C2593F]" />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-medium text-[#1A1918]">{v.title}</h3>
                    <p className="text-xs text-[#767067]">
                      {v.channelName} · {v.publishedAt ? v.publishedAt.slice(0, 10) : "Recent"}
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
            3. Popular Learning Videos
          </h2>
          <div className="mt-4 space-y-3">
            {popular.map((v) => (
              <Link key={v.slug} href={`/videos/${v.slug}`} className="block">
                <Card className="flex items-center gap-4 p-4 hover:border-[#C2593F]/60">
                  <PlayCircle className="h-8 w-8 shrink-0 text-[#2F6F4E]" />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-medium text-[#1A1918]">{v.title}</h3>
                    <p className="text-xs text-[#767067]">
                      {v.channelName} · <span className="capitalize">{v.difficulty}</span>
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Beginner-Friendly & 5. Advanced Technical */}
      <section className="mt-12">
        <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
          4. Beginner-Friendly Guides
        </h2>
        <div className="mt-4 grid gap-6 md:grid-cols-3">
          {beginner.map((v) => (
            <VideoCard key={v.youtubeVideoId} video={v} />
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
          5. Advanced Technical Tutorials
        </h2>
        <div className="mt-4 grid gap-6 md:grid-cols-3">
          {advanced.map((v) => (
            <VideoCard key={v.youtubeVideoId} video={v} />
          ))}
        </div>
      </section>

      {/* 6. Official Anthropic & 7. Community-Recommended */}
      <section className="mt-12 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="font-editorial flex items-center gap-2 text-2xl font-semibold text-[#1A1918]">
            <ShieldCheck className="h-5 w-5 text-[#2F6F4E]" />
            6. Official Anthropic Videos
          </h2>
          <div className="mt-4 space-y-3">
            {officialAnthropic.map((v) => (
              <Link key={v.slug} href={`/videos/${v.slug}`} className="block">
                <Card className="p-4 hover:border-[#C2593F]/60">
                  <h3 className="font-medium text-[#1A1918]">{v.title}</h3>
                  <p className="mt-1 text-xs text-[#5E5A54]">{v.whyUseful}</p>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
            7. Ecosystem &amp; Community-Recommended
          </h2>
          <div className="mt-4 space-y-3">
            {communityRecommended.map((v) => (
              <Link key={v.slug} href={`/videos/${v.slug}`} className="block">
                <Card className="p-4 hover:border-[#C2593F]/60">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-[#1A1918]">{v.title}</h3>
                    <Badge tone="neutral">{v.channelName}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#5E5A54]">{v.whyUseful}</p>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Topic-Based Video Collections */}
      <section className="mt-12">
        <div className="flex items-end justify-between">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
            8. Topic-Based Video Collections
          </h2>
          <Link href="/videos/topics" className="text-xs font-medium text-[#C2593F] hover:underline">
            All topics &rarr;
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {topics.map((t) => (
            <Link
              key={t.slug}
              href={`/videos/topics/${t.slug}`}
              className="rounded-full border border-[#E5DEC9] bg-[#FFFDF9] px-4 py-2 text-xs font-medium text-[#1A1918] hover:border-[#C2593F] hover:text-[#C2593F]"
            >
              {t.name}
            </Link>
          ))}
        </div>
      </section>

      {/* 9. Curated Playlists */}
      <section className="mt-12">
        <div className="flex items-end justify-between">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
            9. Curated Playlists
          </h2>
          <Link href="/videos/playlists" className="text-xs font-medium text-[#C2593F] hover:underline">
            Explore playlists &rarr;
          </Link>
        </div>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {playlists.map((pl) => (
            <Link key={pl.slug} href="/videos/playlists" className="block">
              <Card className="h-full p-5 hover:border-[#C2593F]/60">
                <div className="flex items-center justify-between">
                  <Badge tone="terracotta" className="capitalize">{pl.difficulty}</Badge>
                  <span className="text-xs text-[#767067]">{pl.videos.length} videos</span>
                </div>
                <h3 className="font-editorial mt-3 text-xl font-semibold text-[#1A1918]">
                  {pl.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5E5A54]">{pl.description}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* 10. Video-Based Learning Paths */}
      <section className="mt-12">
        <div className="flex items-end justify-between">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
            10. Video-Based Learning Paths
          </h2>
          <Link href="/videos/learning-paths" className="text-xs font-medium text-[#C2593F] hover:underline">
            View interactive paths &rarr;
          </Link>
        </div>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {learningPaths.map((lp) => (
            <Link key={lp.slug} href="/videos/learning-paths" className="block">
              <Card className="h-full p-6 hover:border-[#C2593F]/60">
                <div className="flex items-center justify-between">
                  <Badge tone="verified" className="capitalize">{lp.difficulty}</Badge>
                  <span className="text-xs text-[#767067]">
                    {lp.steps.length} mixed-format steps · {lp.estimatedMinutes} min
                  </span>
                </div>
                <h3 className="font-editorial mt-3 text-xl font-semibold text-[#1A1918]">
                  {lp.title}
                </h3>
                <p className="mt-2 text-sm text-[#5E5A54]">{lp.summary}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#C2593F]">
                  Open Learning Path <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
