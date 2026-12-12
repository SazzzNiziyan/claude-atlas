import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { db } from "@/db";
import { reviews, tools, users } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  let profile: {
    id: string;
    name: string;
    username: string;
    headline: string | null;
    bio: string | null;
  } | null = null;
  let authoredTools: Array<{ slug: string; name: string; toolType: string }> = [];
  let userReviews: Array<{ id: string; title: string; body: string }> = [];

  try {
    const [u] = await db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
        headline: users.headline,
        bio: users.bio,
      })
      .from(users)
      .where(eq(users.username, username.toLowerCase()))
      .limit(1);

    if (u) {
      profile = u;
      authoredTools = await db
        .select({ slug: tools.slug, name: tools.name, toolType: tools.toolType })
        .from(tools)
        .where(eq(tools.authorId, u.id));
      userReviews = await db
        .select({ id: reviews.id, title: reviews.title, body: reviews.body })
        .from(reviews)
        .where(eq(reviews.userId, u.id))
        .orderBy(desc(reviews.createdAt))
        .limit(10);
    }
  } catch {
    if (username === "elena_admin" || username === "marcus_mod" || username === "priya_builds") {
      profile = {
        id: "ref-user",
        name: username === "elena_admin" ? "Elena Vance" : username === "marcus_mod" ? "Marcus Chen" : "Priya Nair",
        username,
        headline: "Claude Atlas Community Contributor",
        bio: "Contributor profile (database offline; displaying reference profile).",
      };
    }
  }

  if (!profile) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Community", href: "/community" },
          { label: `@${profile.username}` },
        ]}
      />

      <Card className="p-8">
        <Badge tone="terracotta">@{profile.username}</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          {profile.name}
        </h1>
        {profile.headline && (
          <p className="mt-2 text-sm font-medium text-ink">{profile.headline}</p>
        )}
        {profile.bio && <p className="mt-3 text-sm leading-relaxed text-ink-muted">{profile.bio}</p>}
      </Card>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            Published Listings ({authoredTools.length})
          </h2>
          {authoredTools.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No published tools yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {authoredTools.map((t) => (
                <li key={t.slug}>
                  <Link href={`/discover/${t.slug}`} className="text-accent-text hover:underline">
                    {t.name}
                  </Link>{" "}
                  <span className="text-xs uppercase text-ink-subtle">({t.toolType})</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            Reviews ({userReviews.length})
          </h2>
          {userReviews.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">No reviews written yet.</p>
          ) : (
            <ul className="mt-3 space-y-3 text-sm">
              {userReviews.map((r) => (
                <li key={r.id}>
                  <p className="font-medium text-ink">{r.title}</p>
                  <p className="text-xs text-ink-muted">{r.body.slice(0, 140)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
