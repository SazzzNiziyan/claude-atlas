import Link from "next/link";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { VideoCard } from "@/components/videos/VideoCard";
import { Card } from "@/components/ui/primitives";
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
  const topicTitle = topic?.name ?? slug.replace(/-/g, " ");

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Learn", href: "/learn" },
          { label: "YouTube Learning Hub", href: "/videos" },
          { label: "Video Topics", href: "/videos/topics" },
          { label: topicTitle },
        ]}
        backLink={{ label: "Back to Video Topics", href: "/videos/topics" }}
        badge={topic?.categoryName ?? "Topic Collection"}
        title={topicTitle}
        description="Verified workshops, walkthroughs, and technical tutorials indexed for this subject."
        actions={
          <Link
            href="/videos/learning-paths"
            className="inline-flex h-10 items-center rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink hover:bg-muted"
          >
            View Related Learning Paths &rarr;
          </Link>
        }
        sectionNav="learn"
      />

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
