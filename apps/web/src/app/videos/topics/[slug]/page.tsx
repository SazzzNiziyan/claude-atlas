import { VideoCard } from "@/components/videos/VideoCard";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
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
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Video Learning Hub", href: "/videos" },
          { label: "Topics", href: "/videos/topics" },
          { label: topic?.name ?? slug.replace(/-/g, " ") },
        ]}
      />

      <div className="border-b border-edge pb-6">
        <Badge tone="terracotta">{topic?.categoryName ?? "Topic"}</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          {topic?.name ?? slug.replace(/-/g, " ")}
        </h1>
      </div>

      {videos.length === 0 ? (
        <Card className="mt-8 p-8 text-sm text-ink-muted">
          No approved videos indexed for this topic yet.
        </Card>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {videos.map((v) => (
            <VideoCard key={v.youtubeVideoId} video={v} />
          ))}
        </div>
      )}
    </div>
  );
}
