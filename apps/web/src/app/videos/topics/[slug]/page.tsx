import Link from "next/link";
import { VideoCard } from "@/components/videos/VideoCard";
import { Badge, Card } from "@/components/ui/primitives";
import { listPublishedVideos, listVideoTopics } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function VideoTopicDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ videos }, topics] = await Promise.all([
    listPublishedVideos({ topicSlug: slug }),
    listVideoTopics(),
  ]);
  const topic = topics.find((t) => t.slug === slug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/videos/topics" className="text-xs font-medium text-[#C2593F] hover:underline">
        &larr; All Video Topics
      </Link>
      <div className="mt-4 border-b border-[#E5DEC9] pb-6">
        <Badge tone="terracotta">{topic?.categoryName ?? "Topic"}</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-[#1A1918]">
          {topic?.name ?? slug.replace(/-/g, " ")}
        </h1>
      </div>

      {videos.length === 0 ? (
        <Card className="mt-8 p-8 text-sm text-[#5E5A54]">
          No approved videos indexed for this topic yet.
        </Card>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {videos.map((v) => (
            <VideoCard key={v.youtubeVideoId} video={v} />
          ))}
        </div>
      )}
    </div>
  );
}
