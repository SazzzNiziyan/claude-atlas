import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { Bell, Bookmark, CheckCircle2, FileText, PlayCircle } from "lucide-react";
import { auth } from "@/auth";
import { Badge, Card } from "@/components/ui/primitives";
import { db } from "@/db";
import {
  bookmarks,
  learningProgress,
  notifications,
  submissions,
  tools,
  tutorialsMetadata,
  userVideoBookmarks,
  userVideoProgress,
  videos,
} from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth().catch(() => null);
  if (!session?.user?.id) {
    redirect("/auth/signin");
  }

  let savedTools: Array<{ slug: string; name: string; toolType: string }> = [];
  let progressList: Array<{
    slug: string;
    title: string;
    progressPercent: number;
    status: string;
  }> = [];
  let mySubmissions: Array<{ id: string; title: string; status: string }> = [];
  let myNotifications: Array<{ id: string; title: string; body: string; linkUrl: string | null }> = [];
  let savedVideos: Array<{ slug: string; title: string }> = [];
  let watchedVideos: Array<{ slug: string; title: string; status: string }> = [];

  try {
    savedTools = await db
      .select({ slug: tools.slug, name: tools.name, toolType: tools.toolType })
      .from(bookmarks)
      .innerJoin(tools, eq(bookmarks.toolId, tools.id))
      .where(eq(bookmarks.userId, session.user.id));

    progressList = await db
      .select({
        slug: tutorialsMetadata.slug,
        title: tutorialsMetadata.title,
        progressPercent: learningProgress.progressPercent,
        status: learningProgress.status,
      })
      .from(learningProgress)
      .innerJoin(
        tutorialsMetadata,
        eq(learningProgress.tutorialMetadataId, tutorialsMetadata.id),
      )
      .where(eq(learningProgress.userId, session.user.id));

    mySubmissions = await db
      .select({ id: submissions.id, title: submissions.title, status: submissions.status })
      .from(submissions)
      .where(eq(submissions.submitterId, session.user.id))
      .orderBy(desc(submissions.createdAt));

    myNotifications = await db
      .select({
        id: notifications.id,
        title: notifications.title,
        body: notifications.body,
        linkUrl: notifications.linkUrl,
      })
      .from(notifications)
      .where(eq(notifications.userId, session.user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(6);

    savedVideos = await db
      .select({ slug: videos.slug, title: videos.title })
      .from(userVideoBookmarks)
      .innerJoin(videos, eq(userVideoBookmarks.videoId, videos.id))
      .where(eq(userVideoBookmarks.userId, session.user.id));

    watchedVideos = await db
      .select({ slug: videos.slug, title: videos.title, status: userVideoProgress.status })
      .from(userVideoProgress)
      .innerJoin(videos, eq(userVideoProgress.videoId, videos.id))
      .where(eq(userVideoProgress.userId, session.user.id));
  } catch {
    // DB offline handled cleanly with empty collections
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DEC9] pb-8">
        <div>
          <Badge tone="terracotta">Personal Workspace</Badge>
          <h1 className="font-editorial mt-3 text-4xl font-semibold text-[#1A1918]">
            Welcome, {session.user.name ?? session.user.username}
          </h1>
          <p className="mt-1 text-sm text-[#5E5A54]">
            Roles: {session.user.roles.join(", ")}
          </p>
        </div>
        <Link
          href="/marketplace/submit"
          className="rounded-lg bg-[#C2593F] px-4 py-2 text-sm font-medium text-white hover:bg-[#A74730]"
        >
          New Submission
        </Link>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-[#1A1918]">
            <CheckCircle2 className="h-5 w-5 text-[#2F6F4E]" />
            Learning Progress ({progressList.length})
          </h2>
          {progressList.length === 0 ? (
            <p className="mt-3 text-sm text-[#5E5A54]">
              No tracked guides yet. Start a path in{" "}
              <Link href="/learn" className="text-[#C2593F] underline">
                Education
              </Link>
              .
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {progressList.map((p) => (
                <li key={p.slug} className="rounded-lg border border-[#E5DEC9] bg-[#FAF8F4] p-3">
                  <div className="flex justify-between text-sm font-medium">
                    <Link href={`/learn/${p.slug}`} className="hover:text-[#C2593F]">
                      {p.title}
                    </Link>
                    <span>{p.progressPercent}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#EDE7D9]">
                    <div
                      className="h-full rounded-full bg-[#C2593F]"
                      style={{ width: `${p.progressPercent}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-[#1A1918]">
            <Bookmark className="h-5 w-5 text-[#C2593F]" />
            Bookmarked Tools ({savedTools.length})
          </h2>
          {savedTools.length === 0 ? (
            <p className="mt-3 text-sm text-[#5E5A54]">
              Bookmark MCP servers, skills, or agents from{" "}
              <Link href="/discover" className="text-[#C2593F] underline">
                Discovery
              </Link>
              .
            </p>
          ) : (
            <ul className="mt-4 space-y-2 text-sm">
              {savedTools.map((t) => (
                <li key={t.slug} className="flex items-center justify-between border-b border-[#EDE7D9] pb-2">
                  <Link href={`/discover/${t.slug}`} className="font-medium hover:text-[#C2593F]">
                    {t.name}
                  </Link>
                  <Badge tone="neutral">{t.toolType}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-[#1A1918]">
            <FileText className="h-5 w-5 text-[#C2593F]" />
            My Submissions ({mySubmissions.length})
          </h2>
          {mySubmissions.length === 0 ? (
            <p className="mt-3 text-sm text-[#5E5A54]">No community submissions yet.</p>
          ) : (
            <ul className="mt-4 space-y-2 text-sm">
              {mySubmissions.map((s) => (
                <li key={s.id} className="flex items-center justify-between">
                  <span>{s.title}</span>
                  <Badge tone={s.status === "approved" ? "verified" : "warning"}>
                    {s.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-[#1A1918]">
            <Bell className="h-5 w-5 text-[#C2593F]" />
            Notifications ({myNotifications.length})
          </h2>
          {myNotifications.length === 0 ? (
            <p className="mt-3 text-sm text-[#5E5A54]">You are all caught up.</p>
          ) : (
            <ul className="mt-4 space-y-3 text-xs">
              {myNotifications.map((n) => (
                <li key={n.id} className="rounded-lg border border-[#E5DEC9] bg-[#FAF8F4] p-3">
                  <p className="font-semibold text-[#1A1918]">{n.title}</p>
                  <p className="mt-1 text-[#5E5A54]">{n.body}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6 md:col-span-2">
          <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-[#1A1918]">
            <PlayCircle className="h-5 w-5 text-[#C2593F]" />
            Video Learning Bookmarks ({savedVideos.length}) &amp; Watched ({watchedVideos.length})
          </h2>
          {savedVideos.length === 0 && watchedVideos.length === 0 ? (
            <p className="mt-3 text-sm text-[#5E5A54]">
              Explore curated masterclasses in{" "}
              <Link href="/videos" className="text-[#C2593F] underline">
                Video Learning
              </Link>
              .
            </p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <ul className="space-y-2 text-sm">
                {savedVideos.map((v) => (
                  <li key={v.slug}>
                    <Link href={`/videos/${v.slug}`} className="font-medium text-[#C2593F] hover:underline">
                      ★ {v.title}
                    </Link>
                  </li>
                ))}
              </ul>
              <ul className="space-y-2 text-sm">
                {watchedVideos.map((v) => (
                  <li key={v.slug} className="flex items-center justify-between">
                    <Link href={`/videos/${v.slug}`} className="hover:text-[#C2593F]">
                      {v.title}
                    </Link>
                    <Badge tone="verified">{v.status}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
