import Link from "next/link";
import { VideoCard } from "@/components/videos/VideoCard";
import { Badge } from "@/components/ui/primitives";
import { listVideoPlaylists } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function VideoPlaylistsPage() {
  const playlists = await listVideoPlaylists();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/videos" className="text-xs font-medium text-[#C2593F] hover:underline">
        &larr; Back to Video Learning Hub
      </Link>
      <div className="mt-4 border-b border-[#E5DEC9] pb-6">
        <Badge tone="terracotta">Curated Sequences</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-[#1A1918]">
          Editorial Video Playlists
        </h1>
      </div>

      <div className="mt-8 space-y-12">
        {playlists.map((pl) => (
          <section key={pl.slug}>
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="terracotta" className="capitalize">
                {pl.difficulty}
              </Badge>
              <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
                {pl.title}
              </h2>
            </div>
            <p className="mt-2 text-sm text-[#5E5A54]">{pl.description}</p>
            <div className="mt-4 grid gap-6 md:grid-cols-3">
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
