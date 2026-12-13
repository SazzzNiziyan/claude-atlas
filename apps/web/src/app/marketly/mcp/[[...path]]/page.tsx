import {
  buildSectionMetadata,
  MarketlySectionPage,
  type MarketlySectionRouteProps,
} from "@/components/marketly/MarketlySectionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(props: MarketlySectionRouteProps) {
  return buildSectionMetadata("mcp", props);
}

export default function Page(props: MarketlySectionRouteProps) {
  return <MarketlySectionPage sectionId="mcp" {...props} />;
}
