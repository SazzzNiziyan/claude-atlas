import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { CheckCircle2, ExternalLink, Terminal } from "lucide-react";
import { auth } from "@/auth";
import { ToolDetailInteractions } from "@/components/catalog/ToolDetailInteractions";
import { Badge, Card } from "@/components/ui/primitives";
import { db } from "@/db";
import { bookmarks } from "@/db/schema";
import { getToolDetailBySlug } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function ToolDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth().catch(() => null);
  const { tool, versions, reviewsList, commentsList } = await getToolDetailBySlug(slug);

  if (!tool) {
    notFound();
  }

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
        <Badge tone="verified">
          <CheckCircle2 className="h-3 w-3" />
          {tool.verificationStatus}
        </Badge>
        <Badge tone="neutral">{tool.categoryName}</Badge>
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

      <div className="mt-6 flex flex-wrap gap-3 text-sm">
        <a
          href={tool.officialUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1918] px-4 py-2 text-xs font-medium text-white hover:bg-[#33312F]"
        >
          Official Site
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
        <Link
          href={`/discover/compare?tools=${tool.slug}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-4 py-2 text-xs font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
        >
          Compare Tool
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
          </Card>

          <Card className="p-5">
            <h3 className="font-editorial text-lg font-semibold text-[#1A1918]">
              Version History
            </h3>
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
          </Card>
        </div>
      </div>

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
