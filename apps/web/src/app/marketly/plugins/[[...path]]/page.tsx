import {
  buildSectionMetadata,
  MarketlySectionPage,
  type MarketlySectionRouteProps,
} from "@/components/marketly/MarketlySectionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(props: MarketlySectionRouteProps) {
  return buildSectionMetadata("plugins", props);
}

export default function Page(props: MarketlySectionRouteProps) {
  return <MarketlySectionPage sectionId="plugins" {...props} />;
}
