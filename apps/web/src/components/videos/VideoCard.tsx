import Link from "next/link";
import { Clock, ExternalLink, PlayCircle, ShieldCheck } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import type { CatalogVideo } from "@/lib/videos";

export function VideoCard({ video }: { video: CatalogVideo }) {
  return (
    <Card className="flex h-full flex-col overflow-hidden transition-colors hover:border-[#C2593F]/60">
      <Link href={`/videos/${video.slug}`} className="group relative block aspect-video bg-[#1A1918]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          className="h-full w-full object-cover transition-opacity group-hover:opacity-90"
        />
        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-[#1A1918]/85 px-2 py-1 text-[11px] font-medium text-white">
          <PlayCircle className="h-3.5 w-3.5 text-[#F7EAE6]" />
          Watch
        </span>
        {video.durationLabel && (
          <span className="font-mono-code absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded bg-[#1A1918]/85 px-2 py-0.5 text-[11px] text-white">
            <Clock className="h-3 w-3" />
            {video.durationLabel}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {video.isOfficial ? (
              <Badge tone="verified">
                <ShieldCheck className="h-3 w-3" />
                Official
              </Badge>
            ) : (
              <Badge tone="neutral">Community</Badge>
            )}
            <Badge tone="terracotta" className="capitalize">
              {video.difficulty}
            </Badge>
          </div>

          <Link href={`/videos/${video.slug}`} className="mt-3 block">
            <h3 className="font-editorial line-clamp-2 text-lg font-semibold text-[#1A1918] hover:text-[#C2593F]">
              {video.title}
            </h3>
          </Link>

          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#5E5A54]">
            {video.whyUseful}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#EDE7D9] pt-3 text-xs text-[#767067]">
          <a
            href={video.channelUrl}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-[#1A1918] hover:text-[#C2593F]"
          >
            {video.channelName}
          </a>
          <a
            href={video.canonicalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#C2593F] hover:underline"
          >
            YouTube
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </Card>
  );
}
