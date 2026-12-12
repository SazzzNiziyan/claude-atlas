import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { Bell, Bookmark, CheckCircle2, FileText, Palette, PlayCircle } from "lucide-react";
import { auth } from "@/auth";
import { ThemeSelector } from "@/components/theme/ThemeProvider";
import { Badge, Breadcrumbs, Card, ProgressBar } from "@/components/ui/primitives";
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
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Dashboard" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-edge pb-8">
        <div>
          <Badge tone="terracotta">Personal Workspace</Badge>
          <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
            Welcome, {session.user.name ?? session.user.username}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Roles: {session.user.roles.join(", ")}
          </p>
        </div>
        <Link
          href="/marketplace/submit"
          className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-hover"
        >
          New Submission
        </Link>
      </div>

      {/* Appearance & Account Preferences */}
      <Card className="mt-8 flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
            <Palette className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-editorial text-xl font-semibold text-ink">
              Appearance &amp; Theme Preference
            </h2>
            <p className="text-xs text-ink-muted">
              Choose Light, Dark, or follow your OS setting. Synced locally and to your profile.
            </p>
          </div>
        </div>
        <ThemeSelector variant="full" />
      </Card>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-ink">
            <CheckCircle2 className="h-5 w-5 text-verified" aria-hidden="true" />
            Learning Progress ({progressList.length})
          </h2>
          {progressList.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">
              No tracked guides yet. Start a path in{" "}
              <Link href="/learn" className="text-accent-text underline">
                Education
              </Link>
              .
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {progressList.map((p) => (
                <li key={p.slug} className="rounded-lg border border-edge bg-elevated p-3.5">
                  <div className="mb-2 flex justify-between text-sm font-medium text-ink">
                    <Link href={`/learn/${p.slug}`} className="hover:text-accent-text">
                      {p.title}
                    </Link>
                    <span className="font-mono-code text-xs text-accent-text">{p.progressPercent}%</span>
                  </div>
                  <ProgressBar value={p.progressPercent} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-ink">
            <Bookmark className="h-5 w-5 text-accent-text" aria-hidden="true" />
            Bookmarked Tools ({savedTools.length})
          </h2>
          {savedTools.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">
              Bookmark MCP servers, skills, or agents from{" "}
              <Link href="/discover" className="text-accent-text underline">
                Discovery
              </Link>
              .
            </p>
          ) : (
            <ul className="mt-4 space-y-2 text-sm">
              {savedTools.map((t) => (
                <li key={t.slug} className="flex items-center justify-between border-b border-edge pb-2">
                  <Link href={`/discover/${t.slug}`} className="font-medium text-ink hover:text-accent-text">
                    {t.name}
                  </Link>
                  <Badge tone="neutral">{t.toolType}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-ink">
            <FileText className="h-5 w-5 text-accent-text" aria-hidden="true" />
            My Submissions ({mySubmissions.length})
          </h2>
          {mySubmissions.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No community submissions yet.</p>
          ) : (
            <ul className="mt-4 space-y-2 text-sm">
              {mySubmissions.map((s) => (
                <li key={s.id} className="flex items-center justify-between">
                  <span className="text-ink">{s.title}</span>
                  <Badge tone={s.status === "approved" ? "verified" : "warning"}>
                    {s.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-ink">
            <Bell className="h-5 w-5 text-accent-text" aria-hidden="true" />
            Notifications ({myNotifications.length})
          </h2>
          {myNotifications.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">You are all caught up.</p>
          ) : (
            <ul className="mt-4 space-y-3 text-xs">
              {myNotifications.map((n) => (
                <li key={n.id} className="rounded-lg border border-edge bg-elevated p-3">
                  <p className="font-semibold text-ink">{n.title}</p>
                  <p className="mt-1 text-ink-muted">{n.body}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6 md:col-span-2">
          <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-ink">
            <PlayCircle className="h-5 w-5 text-accent-text" aria-hidden="true" />
            Video Learning Bookmarks ({savedVideos.length}) &amp; Watched ({watchedVideos.length})
          </h2>
          {savedVideos.length === 0 && watchedVideos.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">
              Explore curated masterclasses in{" "}
              <Link href="/videos" className="text-accent-text underline">
                Video Learning
              </Link>
              .
            </p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <ul className="space-y-2 text-sm">
                {savedVideos.map((v) => (
                  <li key={v.slug}>
                    <Link href={`/videos/${v.slug}`} className="font-medium text-accent-text hover:underline">
                      ★ {v.title}
                    </Link>
                  </li>
                ))}
              </ul>
              <ul className="space-y-2 text-sm">
                {watchedVideos.map((v) => (
                  <li key={v.slug} className="flex items-center justify-between">
                    <Link href={`/videos/${v.slug}`} className="text-ink hover:text-accent-text">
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
