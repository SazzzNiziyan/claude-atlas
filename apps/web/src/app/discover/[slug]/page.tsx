import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { CheckCircle2, ExternalLink, Shield, Terminal } from "lucide-react";
import { auth } from "@/auth";
import { ToolDetailInteractions } from "@/components/catalog/ToolDetailInteractions";
import { Badge, Card } from "@/components/ui/primitives";
import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { getToolDetailBySlug, listTutorialsMetadata } from "@/lib/catalog";
import { listPublishedVideos } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function ToolDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth().catch(() => null);
  const { tool, relatedTools, versions, reviewsList, commentsList } =
    await getToolDetailBySlug(slug);

  if (!tool) {
    notFound();
  }

  const [{ videos }, { tutorials }] = await Promise.all([
    listPublishedVideos({ q: tool.name.split(" ")[0] ?? tool.toolType }),
    listTutorialsMetadata(),
  ]);
  const relatedVideos = videos.slice(0, 3);
  const relatedTutorials = tutorials
    .filter((tut) => {
      const hay = `${tut.title} ${tut.summary}`.toLowerCase();
      return (
        hay.includes(tool.toolType) ||
        tool.tags.some((tg) => hay.includes(tg.replace("-", " ")))
      );
    })
    .slice(0, 3);

  let initialBookmarked = false;
  if (session?.user?.id && !tool.id.startsWith("ref-")) {
    try {
      const bm = await db
        .select({ id: bookmarks.id })
        .from(bookmarks)
        .where(and(eq(bookmarks.userId, session.user.id), eq(bookmarks.toolId, tool.id)))
        .limit(1);
      initialBookmarked = bm.length > 0;
    } catch {
      initialBookmarked = false;
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/discover" className="text-xs font-medium text-[#C2593F] hover:underline">
        &larr; Back to Discovery Directory
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge tone="terracotta" className="uppercase">
          {tool.toolType}
        </Badge>
        <Badge tone={tool.isOfficial ? "verified" : "neutral"}>
          {tool.isOfficial ? "Official Source" : "Community Source"}
        </Badge>
        <Badge tone="verified">
          <CheckCircle2 className="h-3 w-3" />
          {tool.verificationStatus}
        </Badge>
        <Badge tone="neutral">{tool.categoryName}</Badge>
        <Badge tone="neutral" className="capitalize">
          {tool.difficulty}
        </Badge>
        {tool.latestVersion && (
          <Badge tone="neutral" className="font-mono-code">
            v{tool.latestVersion}
          </Badge>
        )}
      </div>

      <h1 className="font-editorial mt-4 text-4xl font-semibold text-[#1A1918]">
        {tool.name}
      </h1>
      <p className="mt-3 text-lg text-[#5E5A54]">{tool.tagline}</p>

      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-[#767067]">
        {tool.sourceName && (
          <span>
            Origin:{" "}
            {tool.sourceBaseUrl ? (
              <a
                href={tool.sourceBaseUrl}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[#C2593F] hover:underline"
              >
                {tool.sourceName}
              </a>
            ) : (
              <strong className="text-[#1A1918]">{tool.sourceName}</strong>
            )}
          </span>
        )}
        {tool.verifiedAt && (
          <span>Last Verified: {tool.verifiedAt.slice(0, 10)}</span>
        )}
        <span className="capitalize">Availability: {tool.availabilityStatus}</span>
      </div>

      <div className="mt-6 flex flex-wrap gap-3 text-sm">
        <a
          href={tool.officialUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1918] px-4 py-2 text-xs font-medium text-white hover:bg-[#33312F]"
        >
          Official Resource
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        {tool.repoUrl && (
          <a
            href={tool.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-4 py-2 text-xs font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
          >
            Source Repository
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        {tool.docsUrl && tool.docsUrl !== tool.officialUrl && (
          <a
            href={tool.docsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-4 py-2 text-xs font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
          >
            Documentation
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        <Link
          href={`/discover/compare?tools=${tool.slug}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-4 py-2 text-xs font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
        >
          Compare Resource
        </Link>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
            Technical Overview
          </h2>
          <p className="mt-3 text-sm leading-7 text-[#4B4742]">{tool.description}</p>

          {tool.evidenceSummary && (
            <div className="mt-5 rounded-lg border border-[#C5E0CF] bg-[#EAF4EE] p-4 text-xs text-[#265B3F]">
              <strong>Verification Evidence:</strong> {tool.evidenceSummary}
            </div>
          )}

          {tool.permissionsNotes && (
            <div className="mt-5 rounded-lg border border-[#E6C7B8] bg-[#FDF4EF] p-4 text-xs text-[#7D311E]">
              <strong className="inline-flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5" />
                Permissions &amp; Security Considerations:
              </strong>{" "}
              {tool.permissionsNotes}
            </div>
          )}

          {tool.prerequisites.length > 0 && (
            <div className="mt-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#767067]">
                Prerequisites
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#4B4742]">
                {tool.prerequisites.map((pre) => (
                  <li key={pre}>{pre}</li>
                ))}
              </ul>
            </div>
          )}

          {tool.examples.length > 0 && (
            <div className="mt-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#767067]">
                Usage Examples
              </h3>
              <ul className="mt-2 space-y-2 text-sm text-[#4B4742]">
                {tool.examples.map((ex) => (
                  <li key={ex} className="rounded-md border border-[#EDE7D9] bg-[#FAF8F4] px-3 py-2">
                    {ex}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tool.installCommand && (
            <div className="mt-6">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#767067]">
                <Terminal className="h-3.5 w-3.5" />
                Install / Run Command
              </h3>
              <pre className="font-mono-code mt-2 overflow-x-auto rounded-lg border border-[#E5DEC9] bg-[#1A1918] p-4 text-xs text-[#FAF8F4]">
                {tool.installCommand}
              </pre>
            </div>
          )}

          {tool.configSnippet && (
            <div className="mt-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#767067]">
                Configuration Snippet
              </h3>
              <pre className="font-mono-code mt-2 overflow-x-auto rounded-lg border border-[#E5DEC9] bg-[#FAF8F4] p-4 text-xs text-[#1A1918]">
                {JSON.stringify(tool.configSnippet, null, 2)}
              </pre>
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="font-editorial text-lg font-semibold text-[#1A1918]">
              Compatibility Matrix
            </h3>
            {tool.compatibility.length === 0 ? (
              <p className="mt-3 text-xs text-[#767067]">
                Surface compatibility notes are not reported by the upstream source.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {tool.compatibility.map((c) => (
                  <li
                    key={c.surface}
                    className="flex items-center justify-between rounded-md border border-[#EDE7D9] bg-[#FAF8F4] px-3 py-2"
                  >
                    <span className="font-medium capitalize text-[#1A1918]">
                      {c.surface.replace("_", " ")}
                    </span>
                    <Badge tone="verified">{c.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="font-editorial text-lg font-semibold text-[#1A1918]">
              Version History
            </h3>
            {versions.length === 0 ? (
              <p className="mt-3 text-xs text-[#767067]">
                No tagged version history published by upstream source.
              </p>
            ) : (
              <ul className="mt-3 space-y-3 text-xs">
                {versions.map((v) => (
                  <li key={v.id} className="border-l-2 border-[#C2593F] pl-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code font-semibold text-[#1A1918]">
                        v{v.version}
                      </span>
                      {v.isLatest && <Badge tone="terracotta">Latest</Badge>}
                    </div>
                    {v.changelog && <p className="mt-1 text-[#5E5A54]">{v.changelog}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* Related Resources, Tutorials & Videos */}
      {(relatedTools.length > 0 || relatedTutorials.length > 0 || relatedVideos.length > 0) && (
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {relatedTools.length > 0 && (
            <Card className="p-5">
              <h3 className="font-editorial text-lg font-semibold text-[#1A1918]">
                Related Ecosystem Resources
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                {relatedTools.map((rt) => (
                  <li key={rt.slug}>
                    <Link
                      href={`/discover/${rt.slug}`}
                      className="font-medium text-[#C2593F] hover:underline"
                    >
                      {rt.name}
                    </Link>
                    <p className="text-[#5E5A54] line-clamp-1">{rt.tagline}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {relatedTutorials.length > 0 && (
            <Card className="p-5">
              <h3 className="font-editorial text-lg font-semibold text-[#1A1918]">
                Related Tutorials &amp; Guides
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                {relatedTutorials.map((tut) => (
                  <li key={tut.slug}>
                    <Link
                      href={`/learn/${tut.slug}`}
                      className="font-medium text-[#C2593F] hover:underline"
                    >
                      {tut.title}
                    </Link>
                    <p className="text-[#5E5A54] line-clamp-1">{tut.summary}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {relatedVideos.length > 0 && (
            <Card className="p-5">
              <h3 className="font-editorial text-lg font-semibold text-[#1A1918]">
                Related YouTube Videos
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                {relatedVideos.map((vid) => (
                  <li key={vid.youtubeVideoId}>
                    <Link
                      href={`/videos/${vid.slug}`}
                      className="font-medium text-[#C2593F] hover:underline"
                    >
                      {vid.title}
                    </Link>
                    <p className="text-[#5E5A54]">{vid.channelName}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}

      <div className="mt-10">
        <ToolDetailInteractions
          toolId={tool.id}
          initialBookmarked={initialBookmarked}
          isAuthenticated={Boolean(session?.user?.id)}
          reviewsList={reviewsList}
          commentsList={commentsList}
        />
      </div>
    </div>
  );
}
