import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { MessageSquare, Users } from "lucide-react";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { db } from "@/db";
import { comments, users } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function CommunityPage() {
  let contributors: Array<{
    name: string;
    username: string;
    headline: string | null;
    bio: string | null;
  }> = [];

  let discussions: Array<{
    id: string;
    body: string;
    authorName: string;
    authorUsername: string;
    createdAt: Date;
  }> = [];

  try {
    contributors = await db
      .select({
        name: users.name,
        username: users.username,
        headline: users.headline,
        bio: users.bio,
      })
      .from(users)
      .where(eq(users.isActive, true))
      .limit(12);

    discussions = await db
      .select({
        id: comments.id,
        body: comments.body,
        authorName: users.name,
        authorUsername: users.username,
        createdAt: comments.createdAt,
      })
      .from(comments)
      .innerJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.moderationStatus, "visible"))
      .orderBy(desc(comments.createdAt))
      .limit(10);
  } catch {
    contributors = [
      {
        name: "Elena Vance",
        username: "elena_admin",
        headline: "Principal Systems Architect & Atlas Maintainer",
        bio: "Maintains curated MCP verification pipelines and LangGraph evaluation suites.",
      },
      {
        name: "Marcus Chen",
        username: "marcus_mod",
        headline: "Community Editor & Workflow Reviewer",
        bio: "Reviews community skills, n8n automations, and security permissions.",
      },
      {
        name: "Priya Nair",
        username: "priya_builds",
        headline: "GenAI Engineer & Creative Technologist",
        bio: "Publishes Claude Code workflows, RAG guides, and motion graphics pipelines.",
      },
    ];
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Community" }]} />

      <div className="border-b border-edge pb-8">
        <Badge tone="terracotta">Community &amp; Contributors</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          Builders, Editors &amp; Discussions
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          Explore contributor profiles, recent technical discussions, and verified community feedback.
        </p>
      </div>

      <section className="mt-8">
        <h2 className="font-editorial flex items-center gap-2 text-2xl font-semibold text-ink">
          <Users className="h-5 w-5 text-accent-text" aria-hidden="true" />
          Contributors
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {contributors.map((c) => (
            <Link key={c.username} href={`/community/${c.username}`}>
              <Card variant="interactive" className="h-full p-6">
                <h3 className="font-editorial text-xl font-semibold text-ink">
                  {c.name}
                </h3>
                <p className="text-xs font-medium text-accent-text">@{c.username}</p>
                {c.headline && (
                  <p className="mt-2 text-xs font-medium text-ink">{c.headline}</p>
                )}
                {c.bio && <p className="mt-2 text-sm text-ink-muted">{c.bio}</p>}
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-editorial flex items-center gap-2 text-2xl font-semibold text-ink">
          <MessageSquare className="h-5 w-5 text-accent-text" aria-hidden="true" />
          Recent Discussions
        </h2>
        {discussions.length === 0 ? (
          <Card className="mt-4 p-6 text-sm text-ink-muted">
            No discussions posted yet. Visit any tool or tutorial page to start a technical conversation.
          </Card>
        ) : (
          <div className="mt-4 space-y-3">
            {discussions.map((d) => (
              <Card key={d.id} className="p-5">
                <div className="flex items-center justify-between text-xs text-ink-subtle">
                  <Link href={`/community/${d.authorUsername}`} className="font-medium text-ink hover:text-accent-text">
                    {d.authorName} (@{d.authorUsername})
                  </Link>
                  <span>{d.createdAt.toLocaleDateString()}</span>
                </div>
                <p className="mt-2 text-sm text-ink-muted">{d.body}</p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
