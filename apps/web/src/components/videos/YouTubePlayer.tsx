import { AlertTriangle, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/primitives";

export function YouTubePlayer({
  youtubeVideoId,
  title,
  canonicalUrl,
  availabilityStatus,
  embeddingAllowed,
}: {
  youtubeVideoId: string;
  title: string;
  canonicalUrl: string;
  availabilityStatus:
    | "available"
    | "unavailable"
    | "private"
    | "deleted"
    | "age_restricted"
    | "embed_disabled";
  embeddingAllowed: boolean;
}) {
  const canEmbed = availabilityStatus === "available" && embeddingAllowed;

  if (!canEmbed) {
    const reasonLabels: Record<string, string> = {
      unavailable: "This video is currently unavailable on YouTube.",
      private: "This video has been marked private by its creator.",
      deleted: "This video is no longer available (deleted on YouTube).",
      age_restricted: "This video is age-restricted and must be viewed directly on YouTube.",
      embed_disabled: "Embedding is disabled by the creator; watch directly on YouTube.",
    };
    return (
      <Card className="flex aspect-video w-full flex-col items-center justify-center border-[#E8C5BB] bg-[#F7EAE6] p-8 text-center">
        <AlertTriangle className="h-8 w-8 text-[#9E3D26]" />
        <h2 className="font-editorial mt-3 text-xl font-semibold text-[#1A1918]">
          Embedded Player Unavailable ({availabilityStatus.replace("_", " ")})
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#5E5A54]">
          {reasonLabels[availabilityStatus] ?? "Embedded playback is currently restricted."}
        </p>
        <a
          href={canonicalUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#C2593F] px-4 py-2 text-sm font-medium text-white hover:bg-[#A74730]"
        >
          Open Original Video on YouTube
          <ExternalLink className="h-4 w-4" />
        </a>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#E5DEC9] bg-[#1A1918]">
        <iframe
          className="h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeVideoId)}?rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E5A54]">
        <span>Official YouTube Embedded Player (privacy-enhanced mode)</span>
        <a
          href={canonicalUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[#C2593F] hover:underline"
        >
          Open on YouTube
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
