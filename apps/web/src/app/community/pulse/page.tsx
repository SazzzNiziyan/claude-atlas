import { Radio } from "lucide-react";
import { PulseFeedClient } from "@/components/community/PulseFeedClient";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs } from "@/components/ui/primitives";
import { listApprovedPulsePosts } from "@/lib/pulse";
import { buildMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "AI Community Pulse — Claude Atlas",
  description:
    "Curated, moderated developer discussions and official announcements across X, Reddit, YouTube, LinkedIn, and Instagram with editorial context.",
  path: "/community/pulse",
});

export default async function CommunityPulsePage() {
  const posts = await listApprovedPulsePosts();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Community", href: "/community" },
          { label: "AI Community Pulse" },
        ]}
      />

      <div className="border-b border-edge pb-8">
        <Badge tone="terracotta">
          <Radio className="mr-1 inline h-3 w-3" /> Moderated Social Discovery
        </Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          AI Community Pulse
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-muted">
          Verified developer discussions, official AI releases, and MCP / Agent engineering
          threads across X, Reddit, YouTube, LinkedIn, and Instagram—paired with original editorial
          context and zero fabricated engagement metrics.
        </p>
        <SectionNav section="community" />
      </div>

      <div className="mt-8">
        <PulseFeedClient posts={posts} />
      </div>
    </div>
  );
}
