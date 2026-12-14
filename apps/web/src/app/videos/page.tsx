import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ListVideo, PlayCircle, Search, ShieldCheck, Users } from "lucide-react";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { VideoCard } from "@/components/videos/VideoCard";
import { AlertBanner, Badge, Card } from "@/components/ui/primitives";
import { GridPageSkeleton } from "@/components/ui/skeletons";
import { buildMetadata } from "@/lib/seo";
import {
  listPublishedVideos,
  listVideoLearningPaths,
  listVideoPlaylists,
  listVideoTopics,
} from "@/lib/videos";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "YouTube Learning Hub — Curated AI Engineering Videos | Claude Atlas",
  description:
    "Curated Anthropic, LangChain, n8n, and community engineering videos paired with tutorials, playlists, and structured video learning paths.",
  path: "/videos",
});

export default function VideosHubPage() {
  return (
    <Suspense fallback={<GridPageSkeleton variant="video" cards={6} />}>
      <VideosHubContent />
    </Suspense>
  );
}

async function VideosHubContent() {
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
      <SectionHeroBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Learn", href: "/learn" },
          { label: "YouTube Learning Hub" },
        ]}
        backLink={{ label: "Back to Learn", href: "/learn" }}
        badge="Video Learning Hub"
        title="Curated YouTube Masterclasses, Technical Workshops & Video Paths"
        description="Discover verified Anthropic, LangChain, n8n, and community engineering videos—cross-checked against official documentation and paired with written tutorials and hands-on tools."
        actions={
          <>
            <Link
              href="/videos/search"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-hover"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Search Videos &amp; Catalog
            </Link>
            <Link
              href="/videos/learning-paths"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink hover:bg-muted"
            >
              <BookOpen className="h-4 w-4 text-accent-text" aria-hidden="true" />
              Video Learning Paths
            </Link>
            <Link
              href="/videos/topics"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink hover:bg-muted"
            >
              Browse Topics
            </Link>
            <Link
              href="/videos/creators"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink hover:bg-muted"
            >
              <Users className="h-4 w-4 text-accent-text" aria-hidden="true" />
              Creators
            </Link>
            <Link
              href="/videos/playlists"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink hover:bg-muted"
            >
              <ListVideo className="h-4 w-4 text-accent-text" aria-hidden="true" />
              Playlists
            </Link>
          </>
        }
        belowActions={
          !dbConnected ? (
            <AlertBanner tone="warning">
              Database offline: displaying verified oEmbed/Atom RSS reference video catalog.
            </AlertBanner>
          ) : undefined
        }
        sectionNav="learn"
      />

      {/* 1. Featured Videos */}
      <section className="mt-12">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              1. Featured Videos
            </h2>
            <p className="text-xs text-ink-muted">Editor-verified foundational masterclasses and workshops.</p>
          </div>
          <Link href="/videos/search?tab=videos" className="text-xs font-medium text-accent-text hover:underline">
            Browse all ({videos.length}) &rarr;
          </Link>
        </div>
        <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((v) => (
            <VideoCard key={v.youtubeVideoId} video={v} />
          ))}
        </div>
      </section>

      {/* 2. Recently Added & 3. Popular Learning Videos */}
      <section className="mt-12 grid gap-10 lg:grid-cols-2">
        <div className="min-w-0">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            2. Recently Added
          </h2>
          <div className="mt-4 space-y-3">
            {recent.map((v) => (
              <Link key={v.slug} href={`/videos/${v.slug}`} className="block">
                <Card variant="interactive" className="flex items-center gap-4 p-4">
                  <PlayCircle className="h-8 w-8 shrink-0 text-accent-text" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-medium text-ink">{v.title}</h3>
                    <p className="text-xs text-ink-subtle">
                      {v.channelName} · {v.publishedAt ? v.publishedAt.slice(0, 10) : "Recent"}
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            3. Popular Learning Videos
          </h2>
          <div className="mt-4 space-y-3">
            {popular.map((v) => (
              <Link key={v.slug} href={`/videos/${v.slug}`} className="block">
                <Card variant="interactive" className="flex items-center gap-4 p-4">
                  <PlayCircle className="h-8 w-8 shrink-0 text-verified" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-medium text-ink">{v.title}</h3>
                    <p className="text-xs text-ink-subtle">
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
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          4. Beginner-Friendly Guides
        </h2>
        <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {beginner.map((v) => (
            <VideoCard key={v.youtubeVideoId} video={v} />
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          5. Advanced Technical Tutorials
        </h2>
        <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {advanced.map((v) => (
            <VideoCard key={v.youtubeVideoId} video={v} />
          ))}
        </div>
      </section>

      {/* 6. Official Anthropic & 7. Community-Recommended */}
      <section className="mt-12 grid gap-10 lg:grid-cols-2">
        <div className="min-w-0">
          <h2 className="font-editorial flex items-center gap-2 text-2xl font-semibold text-ink">
            <ShieldCheck className="h-5 w-5 text-verified" aria-hidden="true" />
            6. Official Anthropic Videos
          </h2>
          <div className="mt-4 space-y-3">
            {officialAnthropic.map((v) => (
              <Link key={v.slug} href={`/videos/${v.slug}`} className="block">
                <Card variant="interactive" className="p-4">
                  <h3 className="font-medium text-ink">{v.title}</h3>
                  <p className="mt-1 text-xs text-ink-muted">{v.whyUseful}</p>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            7. Ecosystem &amp; Community-Recommended
          </h2>
          <div className="mt-4 space-y-3">
            {communityRecommended.map((v) => (
              <Link key={v.slug} href={`/videos/${v.slug}`} className="block">
                <Card variant="interactive" className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-medium text-ink">{v.title}</h3>
                    <Badge tone="neutral">{v.channelName}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{v.whyUseful}</p>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Topic-Based Video Collections */}
      <section className="mt-12">
        <div className="flex items-end justify-between">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            8. Topic-Based Video Collections
          </h2>
          <Link href="/videos/topics" className="text-xs font-medium text-accent-text hover:underline">
            All topics &rarr;
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {topics.map((t) => (
            <Link
              key={t.slug}
              href={`/videos/topics/${t.slug}`}
              className="rounded-full border border-edge bg-surface px-4 py-2 text-xs font-medium text-ink hover:border-accent-brand hover:text-accent-text"
            >
              {t.name}
            </Link>
          ))}
        </div>
      </section>

      {/* 9. Curated Playlists */}
      <section className="mt-12">
        <div className="flex items-end justify-between">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            9. Curated Playlists
          </h2>
          <Link href="/videos/playlists" className="text-xs font-medium text-accent-text hover:underline">
            Explore playlists &rarr;
          </Link>
        </div>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {playlists.map((pl) => (
            <Link key={pl.slug} href="/videos/playlists" className="block">
              <Card variant="interactive" className="h-full p-5">
                <div className="flex items-center justify-between">
                  <Badge tone="terracotta" className="capitalize">{pl.difficulty}</Badge>
                  <span className="text-xs text-ink-subtle">{pl.videos.length} videos</span>
                </div>
                <h3 className="font-editorial mt-3 text-xl font-semibold text-ink">
                  {pl.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">{pl.description}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* 10. Video-Based Learning Paths */}
      <section className="mt-12">
        <div className="flex items-end justify-between">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            10. Video-Based Learning Paths
          </h2>
          <Link href="/videos/learning-paths" className="text-xs font-medium text-accent-text hover:underline">
            View interactive paths &rarr;
          </Link>
        </div>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {learningPaths.map((lp) => (
            <Link key={lp.slug} href="/videos/learning-paths" className="block">
              <Card variant="interactive" className="h-full p-6">
                <div className="flex items-center justify-between">
                  <Badge tone="verified" className="capitalize">{lp.difficulty}</Badge>
                  <span className="text-xs text-ink-subtle">
                    {lp.steps.length} mixed-format steps · {lp.estimatedMinutes} min
                  </span>
                </div>
                <h3 className="font-editorial mt-3 text-xl font-semibold text-ink">
                  {lp.title}
                </h3>
                <p className="mt-2 text-sm text-ink-muted">{lp.summary}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent-text">
                  Open Learning Path <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
