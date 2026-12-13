import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildMarketplaceMetadata, MarketplaceBrowser } from "@/components/marketly/MarketplaceBrowser";
import {
  parseMarketlySearchParams,
  resolveMarketlyPath,
  type MarketlyState,
} from "@/lib/marketly/params";
import type { MarketlySectionId } from "@/lib/marketly/taxonomy";

export interface MarketlySectionRouteProps {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Parse /marketly/{section}/{group?}/{category?} plus query filters; null -> 404. */
async function readState(
  sectionId: MarketlySectionId,
  { params, searchParams }: MarketlySectionRouteProps,
): Promise<MarketlyState | null> {
  const [{ path = [] }, sp] = await Promise.all([params, searchParams]);
  const resolved = resolveMarketlyPath(sectionId, path);
  if (!resolved) return null;
  return {
    ...parseMarketlySearchParams(sp),
    section: sectionId,
    group: resolved.group?.slug ?? null,
    category: resolved.category?.slug ?? null,
  };
}

export async function buildSectionMetadata(
  sectionId: MarketlySectionId,
  props: MarketlySectionRouteProps,
): Promise<Metadata> {
  return buildMarketplaceMetadata(await readState(sectionId, props));
}

/** /marketly/{section} entry point; renders the same browser as /discover. */
export async function MarketlySectionPage({
  sectionId,
  ...props
}: MarketlySectionRouteProps & { sectionId: MarketlySectionId }) {
  const state = await readState(sectionId, props);
  if (!state) notFound();
  return <MarketplaceBrowser mode="marketly" state={state} />;
}
