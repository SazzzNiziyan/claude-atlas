import Link from "next/link";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { listPublishedVideos, listVideoChannels } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function VideoCreatorsPage() {
  const [channels, { videos }] = await Promise.all([
    listVideoChannels(),
    listPublishedVideos(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Video Learning Hub", href: "/videos" },
          { label: "Creators" },
        ]}
      />

      <div className="border-b border-edge pb-6">
        <Badge tone="terracotta">Creator &amp; Channel Directory</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          Verified Creators &amp; Official Channels
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          Official vendor channels and vetted engineering educators. Only verified metadata is displayed; no unverified subscriber metrics are fabricated.
        </p>
        <SectionNav section="learn" />
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {channels.map((ch) => {
          const chVideos = videos.filter((v) => v.channelId === ch.id || v.channelName === ch.name);
          return (
            <Card key={ch.youtubeChannelId} className="p-6">
              <div className="flex items-center justify-between">
                {ch.officialClassification === "official" ? (
                  <Badge tone="verified">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    Official Channel
                  </Badge>
                ) : (
                  <Badge tone="neutral">Community Educator</Badge>
                )}
                {ch.lastVerifiedAt && (
                  <span className="text-xs text-ink-subtle">
                    Verified {ch.lastVerifiedAt.slice(0, 10)}
                  </span>
                )}
              </div>

              <h2 className="font-editorial mt-3 text-2xl font-semibold text-ink">
                {ch.name}
              </h2>
              <p className="mt-2 text-sm text-ink-muted">{ch.description}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {ch.topicsCovered.map((t) => (
                  <span
                    key={t}
                    className="rounded border border-edge bg-elevated px-2 py-0.5 text-[11px] text-ink-muted"
                  >
                    {t}
                  </span>
                ))}
              </div>

              <div className="mt-5 border-t border-edge pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Indexed Videos ({chVideos.length})
                </p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {chVideos.slice(0, 4).map((v) => (
                    <li key={v.slug}>
                      <Link href={`/videos/${v.slug}`} className="text-accent-text hover:underline">
                        {v.title}
                      </Link>
                    </li>
                  ))}
                </ul>
                <a
                  href={ch.channelUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-ink hover:text-accent-text"
                >
                  Open Channel on YouTube <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
