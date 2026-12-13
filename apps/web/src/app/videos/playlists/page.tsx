import Link from "next/link";
import { BookOpen, Users } from "lucide-react";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { VideoCard } from "@/components/videos/VideoCard";
import { Badge } from "@/components/ui/primitives";
import { listVideoPlaylists } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function VideoPlaylistsPage() {
  const playlists = await listVideoPlaylists();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Learn", href: "/learn" },
          { label: "YouTube Learning Hub", href: "/videos" },
          { label: "Playlists" },
        ]}
        backLink={{ label: "Back to YouTube Learning Hub", href: "/videos" }}
        badge="Curated Sequences"
        title="Editorial Video Playlists"
        description="Sequential video tracks ordered from foundational setup through production MCP, RAG, and multi-agent architectures."
        actions={
          <>
            <Link
              href="/videos/learning-paths"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-hover"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Structured Learning Paths
            </Link>
            <Link
              href="/videos/creators"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink hover:bg-muted"
            >
              <Users className="h-4 w-4 text-accent-text" aria-hidden="true" />
              Verified Creators
            </Link>
          </>
        }
        sectionNav="learn"
      />

      <div className="mt-8 space-y-12">
        {playlists.map((pl) => (
          <section key={pl.slug}>
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="terracotta" className="capitalize">
                {pl.difficulty}
              </Badge>
              <h2 className="font-editorial text-2xl font-semibold text-ink">
                {pl.title}
              </h2>
            </div>
            <p className="mt-2 text-sm text-ink-muted">{pl.description}</p>
            <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {pl.videos.map((v) => (
                <VideoCard key={v.youtubeVideoId} video={v} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
