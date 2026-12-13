import { notFound } from "next/navigation";
import { buildMarketplaceMetadata, MarketplaceBrowser } from "@/components/marketly/MarketplaceBrowser";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { parseDiscoverState } from "@/lib/marketly/params";
import { MARKETLY_SECTIONS } from "@/lib/marketly/taxonomy";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

type DiscoverSearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: DiscoverSearchParams }) {
  return buildMarketplaceMetadata(parseDiscoverState(await searchParams));
}

/**
 * Browse All: the complete marketplace directory. Shares its taxonomy, query
 * layer and components with /marketly/{section}; state is in the query string
 * (?section=&group=&category=&q=&sort=&origin=&difficulty=&surface=&page=).
 * Legacy ?type= links are mapped to the matching section.
 */
export default async function DiscoverPage({ searchParams }: { searchParams: DiscoverSearchParams }) {
  const state = parseDiscoverState(await searchParams);
  if (!state) notFound();

  const section = state.section ? MARKETLY_SECTIONS[state.section] : null;
  const videoTopics = state.q
    ? [state.q, section?.noun ?? "claude"]
    : section
      ? [section.label, "claude"]
      : ["mcp", "claude code", "skill", "claude"];
  const relatedVideos = await getRelatedVideosForTopic(videoTopics, { limit: 3 });

  return (
    <MarketplaceBrowser
      mode="discover"
      state={state}
      footer={
        <RelatedVideosSection
          videos={relatedVideos}
          title={state.q ? `Related Video Tutorials for "${state.q}"` : "Related Video Tutorials"}
          subtitle="Verified YouTube demonstrations and walkthroughs paired with the catalogue."
        />
      }
    />
  );
}
