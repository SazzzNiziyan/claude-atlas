"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, MessageSquare } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { PulsePostRecord } from "@/lib/pulse";

const PULSE_PLATFORMS = ["X", "Reddit", "YouTube", "LinkedIn", "Instagram"] as const;

export function PulseFeedClient({ posts }: { posts: PulsePostRecord[] }) {
  const [platform, setPlatform] = useState<string>("all");

  const filtered = useMemo(() => {
    if (platform === "all") return posts;
    return posts.filter((p) => p.platform === platform);
  }, [platform, posts]);

  return (
    <div>
      {/* Platform Filter Tabs */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Filter Community Pulse by platform"
      >
        <button
          type="button"
          role="tab"
          aria-selected={platform === "all"}
          onClick={() => setPlatform("all")}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer",
            platform === "all"
              ? "bg-terracotta text-accent-on-solid"
              : "border border-edge bg-surface text-ink-muted hover:border-edge-strong hover:text-ink",
          )}
        >
          All Platforms ({posts.length})
        </button>
        {PULSE_PLATFORMS.map((plat) => (
          <button
            key={plat}
            type="button"
            role="tab"
            aria-selected={platform === plat}
            onClick={() => setPlatform(plat)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer",
              platform === plat
                ? "bg-terracotta text-accent-on-solid"
                : "border border-edge bg-surface text-ink-muted hover:border-edge-strong hover:text-ink",
            )}
          >
            {plat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card className="mt-6 p-8 text-center">
          <MessageSquare className="mx-auto h-6 w-6 text-ink-subtle" />
          <p className="mt-2 text-sm font-medium text-ink">
            No approved {platform} discussions indexed yet.
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Posts appear here only after source verification and editorial moderation.
          </p>
        </Card>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {filtered.map((post) => (
            <Card key={post.slug} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="terracotta">{post.platform}</Badge>
                      <Badge tone="neutral">{post.topicLabel}</Badge>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-ink">
                      {post.authorName}{" "}
                      <span className="font-normal text-ink-subtle">{post.authorHandle}</span>
                    </p>
                  </div>
                  <span className="text-[11px] text-ink-subtle">
                    {new Date(post.publishedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-ink">{post.postText}</p>

                {/* Original Editorial Context (GEO & SEO) */}
                <div className="mt-3 rounded-lg border border-edge bg-surface-secondary/50 p-3 text-xs leading-relaxed text-ink-muted">
                  {post.editorialContext}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-edge pt-3 text-xs">
                {post.relatedAtlasHref && post.relatedAtlasLabel ? (
                  <Link
                    href={post.relatedAtlasHref}
                    className="inline-flex items-center gap-1 font-semibold text-accent-text hover:underline"
                  >
                    {post.relatedAtlasLabel} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <span />
                )}
                <a
                  href={post.originalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-ink-muted hover:text-ink"
                >
                  View original post <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
