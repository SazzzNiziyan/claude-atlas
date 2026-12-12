import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { Calendar, Clock, ExternalLink, ShieldCheck } from "lucide-react";
import { auth } from "@/auth";
import { VideoCard } from "@/components/videos/VideoCard";
import { VideoDetailInteractions } from "@/components/videos/VideoDetailInteractions";
import { YouTubePlayer } from "@/components/videos/YouTubePlayer";
import { Badge, Card } from "@/components/ui/primitives";
import { db } from "@/db";
import { userVideoBookmarks, userVideoProgress } from "@/db/schema";
import { getVideoDetailBySlug } from "@/lib/videos";

export const dynamic = "force-dynamic";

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
      <Link href="/videos" className="text-xs font-medium text-[#C2593F] hover:underline">
        &larr; Back to Video Learning Hub
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {video.isOfficial && (
          <Badge tone="verified">
            <ShieldCheck className="h-3 w-3" />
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

      <h1 className="font-editorial mt-3 text-3xl font-semibold text-[#1A1918] sm:text-4xl">
        {video.title}
      </h1>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#5E5A54]">
        <a
          href={video.channelUrl}
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-[#1A1918] hover:text-[#C2593F]"
        >
          Channel: {video.channelName}
        </a>
        {video.durationLabel && (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {video.durationLabel}
          </span>
        )}
        {video.publishedAt && (
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            Published {video.publishedAt.slice(0, 10)}
          </span>
        )}
        <a
          href={video.canonicalUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[#C2593F] hover:underline"
        >
          YouTube Source <ExternalLink className="h-3.5 w-3.5" />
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
            <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
              Why This Video Is Useful
            </h2>
            <p className="mt-2 text-sm leading-7 text-[#1A1918]">{video.whyUseful}</p>

            <h3 className="font-editorial mt-6 text-xl font-semibold text-[#1A1918]">
              Overview
            </h3>
            <p className="mt-2 text-sm leading-7 text-[#4B4742]">{video.description}</p>
          </Card>

          <Card className="p-6">
            <h2 className="font-editorial text-xl font-semibold text-[#1A1918]">
              Prerequisites &amp; Topics
            </h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#5E5A54]">
              {video.prerequisites.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              {video.topics.map((t) => (
                <Link
                  key={t.slug}
                  href={`/videos/topics/${t.slug}`}
                  className="rounded-full border border-[#E5DEC9] bg-[#FAF8F4] px-3 py-1 text-xs font-medium text-[#1A1918] hover:border-[#C2593F]"
                >
                  {t.name}
                </Link>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="font-editorial text-lg font-semibold text-[#1A1918]">
              Related Written Tutorials
            </h3>
            {relatedTutorials.length === 0 ? (
              <p className="mt-2 text-xs text-[#5E5A54]">Explore guides in /learn.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {relatedTutorials.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/learn/${t.slug}`} className="font-medium text-[#C2593F] hover:underline">
                      {t.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="font-editorial text-lg font-semibold text-[#1A1918]">
              Related Tools &amp; Projects
            </h3>
            {relatedTools.length === 0 ? (
              <p className="mt-2 text-xs text-[#5E5A54]">Browse directory in /discover.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {relatedTools.map((tl) => (
                  <li key={tl.slug}>
                    <Link href={`/discover/${tl.slug}`} className="font-medium text-[#C2593F] hover:underline">
                      {tl.name}
                    </Link>{" "}
                    <span className="text-xs uppercase text-[#767067]">({tl.toolType})</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {relatedVideos.length > 0 && (
        <section className="mt-12">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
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
