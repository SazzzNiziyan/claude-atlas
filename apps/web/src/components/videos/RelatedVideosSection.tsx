"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Clock,
  ExternalLink,
  FileText,
  Play,
  ShieldCheck,
  X,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { YouTubePlayer } from "@/components/videos/YouTubePlayer";
import type { CatalogVideo } from "@/lib/videos";

export function RelatedVideosSection({
  title = "Related YouTube Tutorials & Deep Dives",
  subtitle = "Matched strictly from verified indexed video metadata — inspect inline or open on YouTube.",
  videos,
  isAuthenticated = false,
  initialBookmarkedIds = [],
  browseHref = "/videos",
  emptyNote = "No closely matching verified videos indexed for this narrow topic yet.",
}: {
  title?: string;
  subtitle?: string;
  videos: CatalogVideo[];
  isAuthenticated?: boolean;
  initialBookmarkedIds?: string[];
  browseHref?: string;
  emptyNote?: string;
}) {
  const [activeEmbedId, setActiveEmbedId] = useState<string | null>(null);
  const [bookmarkedSet, setBookmarkedSet] = useState<Set<string>>(
    () => new Set(initialBookmarkedIds),
  );
  const [bookmarkMsg, setBookmarkMsg] = useState<string | null>(null);

  const activeVideo = videos.find((v) => v.youtubeVideoId === activeEmbedId) ?? null;

  async function toggleBookmark(videoId: string) {
    if (!isAuthenticated) {
      setBookmarkMsg("Sign in to save video bookmarks to your personal workspace.");
      return;
    }
    setBookmarkMsg(null);
    try {
      const res = await fetch("/api/videos/bookmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookmarkMsg(data.error ?? "Could not update video bookmark.");
        return;
      }
      setBookmarkedSet((prev) => {
        const next = new Set(prev);
        if (data.bookmarked) next.add(videoId);
        else next.delete(videoId);
        return next;
      });
    } catch {
      setBookmarkMsg("Network error saving video bookmark.");
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-ink">{title}</h2>
          <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
        </div>
        <Link href={browseHref} className="text-xs font-medium text-accent-text hover:underline">
          Browse Video Learning Hub &rarr;
        </Link>
      </div>

      {bookmarkMsg && (
        <p className="rounded-lg border border-edge bg-elevated px-3 py-2 text-xs text-ink-muted">
          {bookmarkMsg}{" "}
          {!isAuthenticated && (
            <Link href="/auth/signin" className="font-medium text-accent-text underline">
              Sign in
            </Link>
          )}
        </p>
      )}

      {activeVideo && (
        <Card className="p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent-text">
                Inline Playback · {activeVideo.channelName}
              </p>
              <h3 className="font-editorial text-lg font-semibold text-ink">
                {activeVideo.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveEmbedId(null)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-edge bg-elevated px-3 text-xs font-medium text-ink hover:bg-muted cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Close Player
            </button>
          </div>
          <YouTubePlayer
            youtubeVideoId={activeVideo.youtubeVideoId}
            title={activeVideo.title}
            canonicalUrl={activeVideo.canonicalUrl}
            availabilityStatus={activeVideo.availabilityStatus}
            embeddingAllowed={activeVideo.embeddingAllowed}
          />
        </Card>
      )}

      {videos.length === 0 ? (
        <Card className="p-6 text-sm text-ink-muted">
          {emptyNote}{" "}
          <Link href={browseHref} className="font-medium text-accent-text underline">
            Explore all verified videos
          </Link>
          .
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {videos.map((video) => {
            const isSaved = bookmarkedSet.has(video.id);
            const isPlaying = activeEmbedId === video.youtubeVideoId;
            return (
              <Card key={video.youtubeVideoId} className="flex h-full flex-col overflow-hidden">
                <div className="relative aspect-video bg-code">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={video.thumbnailUrl}
                    alt={video.title}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setActiveEmbedId(isPlaying ? null : video.youtubeVideoId)
                    }
                    className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-md bg-black/85 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-black cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 text-[#E58B6B]" aria-hidden="true" />
                    {isPlaying ? "Playing Below" : "Play Inline"}
                  </button>
                  {video.durationLabel && (
                    <span className="font-mono-code absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded bg-black/85 px-2 py-0.5 text-[11px] text-white">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {video.durationLabel}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {video.isOfficial ? (
                        <Badge tone="verified">
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                          Official
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Community</Badge>
                      )}
                      <div className="flex items-center gap-1.5">
                        <Badge tone="neutral" className="text-[11px]">
                          <FileText className="h-3 w-3" aria-hidden="true" />
                          {video.transcriptAvailable ? "Transcript" : "Metadata"}
                        </Badge>
                        <Badge tone="terracotta" className="capitalize">
                          {video.difficulty}
                        </Badge>
                      </div>
                    </div>

                    <Link href={`/videos/${video.slug}`} className="mt-3 block">
                      <h3 className="font-editorial line-clamp-2 text-lg font-semibold text-ink transition-colors hover:text-accent-text">
                        {video.title}
                      </h3>
                    </Link>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                      {video.description || video.whyUseful}
                    </p>

                    {video.topics.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {video.topics.slice(0, 2).map((t) => (
                          <Link
                            key={t.slug}
                            href={`/videos/topics/${t.slug}`}
                            className="rounded-md bg-elevated px-2 py-0.5 text-[11px] text-ink-muted hover:text-ink"
                          >
                            {t.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-edge pt-3 text-xs text-ink-subtle">
                    <a
                      href={video.channelUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-ink hover:text-accent-text"
                    >
                      {video.channelName}
                    </a>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => void toggleBookmark(video.id)}
                        aria-label={`Save ${video.title}`}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          isSaved
                            ? "bg-accent-soft text-accent-text"
                            : "bg-elevated text-ink-muted hover:text-ink"
                        }`}
                      >
                        <Bookmark className="h-3 w-3" aria-hidden="true" />
                        {isSaved ? "Saved" : "Save"}
                      </button>
                      <a
                        href={video.canonicalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-accent-text hover:underline"
                      >
                        YouTube
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
