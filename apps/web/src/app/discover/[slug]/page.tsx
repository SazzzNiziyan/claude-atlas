import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { auth } from "@/auth";
import { ToolDetailInteractions } from "@/components/catalog/ToolDetailInteractions";
import { CodeBlock } from "@/components/ui/code-block";
import { AlertBanner, Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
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
  if (session?.user?.id && !tool.id.startsWith("ref-") && !tool.id.startsWith("ext-")) {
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
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Discover", href: "/discover" },
          { label: tool.name },
        ]}
      />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge tone="terracotta" className="uppercase">
          {tool.toolType}
        </Badge>
        <Badge tone={tool.isOfficial ? "verified" : "neutral"}>
          {tool.isOfficial ? "Official Source" : "Community Source"}
        </Badge>
        <Badge tone="verified">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          {tool.verificationStatus}
        </Badge>
        <Badge tone="neutral">{tool.categoryName}</Badge>
        <Badge tone="neutral" className="capitalize">
          {tool.difficulty}
        </Badge>
        {tool.originKind && (
          <Badge tone="neutral" className="capitalize">
            {tool.originKind.replace(/_/g, " ")}
          </Badge>
        )}
        {tool.licenseSpdx && (
          <Badge tone="neutral" className="font-mono-code">
            {tool.licenseSpdx}
          </Badge>
        )}
        {tool.latestVersion && (
          <Badge tone="neutral" className="font-mono-code">
            v{tool.latestVersion}
          </Badge>
        )}
      </div>

      <h1 className="font-editorial mt-4 text-4xl font-semibold text-ink">
        {tool.name}
      </h1>
      <p className="mt-3 text-lg text-ink-muted">{tool.tagline}</p>

      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-ink-subtle">
        {tool.sourceName && (
          <span>
            Origin:{" "}
            {tool.sourceBaseUrl ? (
              <a
                href={tool.sourceBaseUrl}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-accent-text hover:underline"
              >
                {tool.sourceName}
              </a>
            ) : (
              <strong className="text-ink">{tool.sourceName}</strong>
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
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover"
        >
          Official Resource
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        {tool.repoUrl && (
          <a
            href={tool.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-edge-strong bg-surface px-4 text-xs font-medium text-ink hover:bg-elevated"
          >
            Source Repository
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
        {tool.docsUrl && tool.docsUrl !== tool.officialUrl && (
          <a
            href={tool.docsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-edge-strong bg-surface px-4 text-xs font-medium text-ink hover:bg-elevated"
          >
            Documentation
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
        <Link
          href={`/discover/compare?tools=${tool.slug}`}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-edge-strong bg-surface px-4 text-xs font-medium text-ink hover:bg-elevated"
        >
          Compare Resource
        </Link>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Technical Overview
          </h2>
          <p className="mt-3 text-sm leading-7 text-ink-muted">{tool.description}</p>

          {tool.evidenceSummary && (
            <AlertBanner tone="verified" className="mt-5">
              <strong>Verification Evidence:</strong> {tool.evidenceSummary}
            </AlertBanner>
          )}

          {tool.permissionsNotes && (
            <AlertBanner tone="warning" className="mt-4">
              <strong>Permissions &amp; Security Considerations:</strong>{" "}
              {tool.permissionsNotes}
            </AlertBanner>
          )}

          {tool.prerequisites.length > 0 && (
            <div className="mt-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Prerequisites
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-muted">
                {tool.prerequisites.map((pre) => (
                  <li key={pre}>{pre}</li>
                ))}
              </ul>
            </div>
          )}

          {tool.examples.length > 0 && (
            <div className="mt-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Usage Examples
              </h3>
              <ul className="mt-2 space-y-2 text-sm text-ink-muted">
                {tool.examples.map((ex) => (
                  <li
                    key={ex}
                    className="rounded-lg border border-edge bg-elevated px-3.5 py-2.5"
                  >
                    {ex}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tool.installCommand && (
            <div className="mt-6">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Install / Run Command
              </h3>
              <CodeBlock code={tool.installCommand} label="shell" />
            </div>
          )}

          {tool.configSnippet && (
            <div className="mt-6">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Configuration Snippet
              </h3>
              <CodeBlock
                code={JSON.stringify(tool.configSnippet, null, 2)}
                label="json"
              />
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="font-editorial text-lg font-semibold text-ink">
              Compatibility Matrix
            </h3>
            {tool.compatibility.length === 0 ? (
              <p className="mt-3 text-xs text-ink-subtle">
                Surface compatibility notes are not reported by the upstream source.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {tool.compatibility.map((c) => (
                  <li
                    key={c.surface}
                    className="flex items-center justify-between rounded-md border border-edge bg-elevated px-3 py-2"
                  >
                    <span className="font-medium capitalize text-ink">
                      {c.surface.replace("_", " ")}
                    </span>
                    <Badge tone="verified">{c.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="font-editorial text-lg font-semibold text-ink">
              Version History
            </h3>
            {versions.length === 0 ? (
              <p className="mt-3 text-xs text-ink-subtle">
                No tagged version history published by upstream source.
              </p>
            ) : (
              <ul className="mt-3 space-y-3 text-xs">
                {versions.map((v) => (
                  <li key={v.id} className="border-l-2 border-accent pl-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-code font-semibold text-ink">
                        v{v.version}
                      </span>
                      {v.isLatest && <Badge tone="terracotta">Latest</Badge>}
                    </div>
                    {v.changelog && <p className="mt-1 text-ink-muted">{v.changelog}</p>}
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
              <h3 className="font-editorial text-lg font-semibold text-ink">
                Related Ecosystem Resources
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs">
                {relatedTools.map((rt) => (
                  <li key={rt.slug}>
                    <Link
                      href={`/discover/${rt.slug}`}
                      className="font-medium text-accent-text hover:underline"
                    >
                      {rt.name}
                    </Link>
                    <p className="line-clamp-1 text-ink-muted">{rt.tagline}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {relatedTutorials.length > 0 && (
            <Card className="p-5">
              <h3 className="font-editorial text-lg font-semibold text-ink">
                Related Tutorials &amp; Guides
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs">
                {relatedTutorials.map((tut) => (
                  <li key={tut.slug}>
                    <Link
                      href={`/learn/${tut.slug}`}
                      className="font-medium text-accent-text hover:underline"
                    >
                      {tut.title}
                    </Link>
                    <p className="line-clamp-1 text-ink-muted">{tut.summary}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {relatedVideos.length > 0 && (
            <Card className="p-5">
              <h3 className="font-editorial text-lg font-semibold text-ink">
                Related YouTube Videos
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs">
                {relatedVideos.map((vid) => (
                  <li key={vid.youtubeVideoId}>
                    <Link
                      href={`/videos/${vid.slug}`}
                      className="font-medium text-accent-text hover:underline"
                    >
                      {vid.title}
                    </Link>
                    <p className="text-ink-muted">{vid.channelName}</p>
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

