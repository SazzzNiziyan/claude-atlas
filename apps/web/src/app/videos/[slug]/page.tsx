import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ArrowLeft, Calendar, Clock, ExternalLink, ShieldCheck } from "lucide-react";
import { auth } from "@/auth";
import { VideoCard } from "@/components/videos/VideoCard";
import { VideoDetailInteractions } from "@/components/videos/VideoDetailInteractions";
import { YouTubePlayer } from "@/components/videos/YouTubePlayer";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { db } from "@/db";
import { userVideoBookmarks, userVideoProgress } from "@/db/schema";
import {
  buildMetadata,
  buildVideoObjectJsonLd,
  serializeJsonLd,
} from "@/lib/seo";
import { getVideoDetailBySlug } from "@/lib/videos";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { video } = await getVideoDetailBySlug(slug);
  if (!video) {
    return buildMetadata({
      title: "Video Not Found — Claude Atlas",
      description: "Requested tutorial video could not be found.",
      path: `/videos/${slug}`,
      noIndex: true,
    });
  }
  return buildMetadata({
    title: `${video.title} — YouTube Learning Hub | Claude Atlas`,
    description: video.whyUseful || video.description.slice(0, 155),
    path: `/videos/${video.slug}`,
  });
}

export default async function VideoDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth().catch(() => null);
  const { video, relatedVideos, relatedTutorials, relatedTools } =
    await getVideoDetailBySlug(slug);

  if (!video) {
    notFound();
  }

  let initialBookmarked = false;
  let initialCompleted = false;
  if (session?.user?.id && !video.id.startsWith("ref-")) {
    try {
      const [bm] = await db
        .select({ id: userVideoBookmarks.id })
        .from(userVideoBookmarks)
        .where(
          and(
            eq(userVideoBookmarks.userId, session.user.id),
            eq(userVideoBookmarks.videoId, video.id),
          ),
        )
        .limit(1);
      initialBookmarked = Boolean(bm);

      const [prog] = await db
        .select({ status: userVideoProgress.status })
        .from(userVideoProgress)
        .where(
          and(
            eq(userVideoProgress.userId, session.user.id),
            eq(userVideoProgress.videoId, video.id),
          ),
        )
        .limit(1);
      initialCompleted = prog?.status === "completed";
    } catch {
      // keep defaults
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 [&>nav]:mb-0">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Learn", href: "/learn" },
            { label: "YouTube Learning Hub", href: "/videos" },
            { label: video.title },
          ]}
        />
        <Link
          href="/videos"
          aria-label="Back to YouTube Learning Hub"
          className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-edge-strong hover:bg-surface-hover hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
          Back to YouTube Learning Hub
        </Link>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildVideoObjectJsonLd({
              title: video.title,
              description: video.whyUseful || video.description,
              path: `/videos/${video.slug}`,
              thumbnailUrl: video.thumbnailUrl,
              publishedAt: video.publishedAt,
              channelName: video.channelName,
            }),
          ),
        }}
      />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {video.isOfficial && (
          <Badge tone="verified">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Official Channel
          </Badge>
        )}
        {video.categoryName && <Badge tone="neutral">{video.categoryName}</Badge>}
        <Badge tone="terracotta" className="capitalize">
          {video.difficulty}
        </Badge>
        <Badge tone="neutral">
          {video.transcriptAvailable ? "Transcript Indexed" : "Metadata Verified"}
        </Badge>
      </div>

      <h1 className="font-editorial mt-3 text-3xl font-semibold text-ink sm:text-4xl">
        {video.title}
      </h1>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
        <a
          href={video.channelUrl}
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-ink hover:text-accent-text"
        >
          Channel: {video.channelName}
        </a>
        {video.durationLabel && (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {video.durationLabel}
          </span>
        )}
        {video.publishedAt && (
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Published {video.publishedAt.slice(0, 10)}
          </span>
        )}
        <a
          href={video.canonicalUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline"
        >
          YouTube Source <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      <div className="mt-6">
        <YouTubePlayer
          youtubeVideoId={video.youtubeVideoId}
          title={video.title}
          canonicalUrl={video.canonicalUrl}
          availabilityStatus={video.availabilityStatus}
          embeddingAllowed={video.embeddingAllowed}
        />
      </div>

      <div className="mt-6">
        <VideoDetailInteractions
          videoId={video.id}
          initialBookmarked={initialBookmarked}
          initialCompleted={initialCompleted}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              Why This Video Is Useful
            </h2>
            <p className="mt-2 text-sm leading-7 text-ink">{video.whyUseful}</p>

            <h3 className="font-editorial mt-6 text-xl font-semibold text-ink">
              Overview
            </h3>
            <p className="mt-2 text-sm leading-7 text-ink-muted">{video.description}</p>
          </Card>

          <Card className="p-6">
            <h2 className="font-editorial text-xl font-semibold text-ink">
              Prerequisites &amp; Topics
            </h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-muted">
              {video.prerequisites.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              {video.topics.map((t) => (
                <Link
                  key={t.slug}
                  href={`/videos/topics/${t.slug}`}
                  className="rounded-full border border-edge bg-elevated px-3 py-1 text-xs font-medium text-ink hover:border-accent-brand"
                >
                  {t.name}
                </Link>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="font-editorial text-lg font-semibold text-ink">
              Related Written Tutorials
            </h3>
            {relatedTutorials.length === 0 ? (
              <p className="mt-2 text-xs text-ink-muted">Explore guides in /learn.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {relatedTutorials.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/learn/${t.slug}`} className="font-medium text-accent-text hover:underline">
                      {t.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="font-editorial text-lg font-semibold text-ink">
              Related Tools &amp; Projects
            </h3>
            {relatedTools.length === 0 ? (
              <p className="mt-2 text-xs text-ink-muted">Browse directory in /discover.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {relatedTools.map((tl) => (
                  <li key={tl.slug}>
                    <Link href={`/discover/${tl.slug}`} className="font-medium text-accent-text hover:underline">
                      {tl.name}
                    </Link>{" "}
                    <span className="text-xs uppercase text-ink-subtle">({tl.toolType})</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {relatedVideos.length > 0 && (
        <section className="mt-12">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Related Videos
          </h2>
          <div className="mt-4 grid gap-6 md:grid-cols-3">
            {relatedVideos.map((rv) => (
              <VideoCard key={rv.youtubeVideoId} video={rv} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
