import Link from "next/link";
import { desc } from "drizzle-orm";
import { PlusCircle, ShieldCheck } from "lucide-react";
import { ToolCard } from "@/components/catalog/ToolCard";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { db } from "@/db";
import { submissions } from "@/db/schema";
import { listPublishedTools } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function MarketplacePage() {
  const { tools, totalCount } = await listPublishedTools({ sort: "popular", limit: 12 });

  let recentSubmissions: Array<{
    id: string;
    title: string;
    submissionType: string;
    status: string;
    createdAt: Date;
  }> = [];

  try {
    recentSubmissions = await db
      .select({
        id: submissions.id,
        title: submissions.title,
        submissionType: submissions.submissionType,
        status: submissions.status,
        createdAt: submissions.createdAt,
      })
      .from(submissions)
      .orderBy(desc(submissions.createdAt))
      .limit(8);
  } catch {
    recentSubmissions = [];
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Marketplace" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-edge pb-8">
        <div>
          <Badge tone="terracotta">Community Marketplace</Badge>
          <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
            Moderated Tools, Agents &amp; Automation Workflows
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Every community submission passes schema checks, HTTPS source validation,
            and human moderation before publication.
          </p>
        </div>

        <Link
          href="/marketplace/submit"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-hover"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Submit Listing
        </Link>
        <div className="w-full">
          <SectionNav section="community" />
        </div>
      </div>

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Featured Marketplace Listings ({totalCount} total)
          </h2>
          <Link href="/discover" className="text-xs font-medium text-accent-text hover:underline">
            Browse all {totalCount} listings &rarr;
          </Link>
        </div>
        <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      <section className="mt-14">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-verified" aria-hidden="true" />
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Moderation Queue Transparency
          </h2>
        </div>
        {recentSubmissions.length === 0 ? (
          <Card className="mt-4 p-6 text-sm text-ink-muted">
            No pending community submissions in queue right now.
          </Card>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {recentSubmissions.map((sub) => (
              <Card key={sub.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium text-ink">{sub.title}</p>
                  <p className="text-xs uppercase text-ink-subtle">{sub.submissionType}</p>
                </div>
                <Badge tone={sub.status === "approved" ? "verified" : "warning"}>
                  {sub.status}
                </Badge>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
