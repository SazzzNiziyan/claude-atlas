import { VideoCard } from "@/components/videos/VideoCard";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs } from "@/components/ui/primitives";
import { listVideoPlaylists } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function VideoPlaylistsPage() {
  const playlists = await listVideoPlaylists();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Video Learning Hub", href: "/videos" },
          { label: "Playlists" },
        ]}
      />

      <div className="border-b border-edge pb-6">
        <Badge tone="terracotta">Curated Sequences</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          Editorial Video Playlists
        </h1>
        <SectionNav section="learn" />
      </div>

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
