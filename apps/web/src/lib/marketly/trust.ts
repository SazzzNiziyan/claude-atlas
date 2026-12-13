import type { CatalogTool } from "@/lib/catalog";
import { getOriginBadgeLabel } from "@/lib/resource-links";

export type TrustLevel = "official" | "community" | "submitted";

export interface TrustInfo {
  level: TrustLevel;
  label: string;
  tone: "terracotta" | "neutral" | "warning";
  explanation: string;
}

/**
 * Distinguish official resources from community listings and member submissions.
 * "Verified" in Claude Atlas means the listing and canonical URL were confirmed
 * at the source; it never means the software was installed, tested or audited.
 */
export function getTrustInfo(
  tool: Pick<CatalogTool, "isOfficial" | "originKind" | "sourceName">,
): TrustInfo {
  if (tool.isOfficial) {
    return {
      level: "official",
      label: getOriginBadgeLabel(true, tool.originKind),
      tone: "terracotta",
      explanation: `Published in an official source${tool.sourceName ? ` (${tool.sourceName})` : ""}. Claude Atlas has not installed or security-reviewed it.`,
    };
  }
  if (tool.originKind === "user_submitted") {
    return {
      level: "submitted",
      label: "Member submission",
      tone: "warning",
      explanation:
        "Submitted by a Claude Atlas member and approved by a moderator. Not independently verified or tested.",
    };
  }
  return {
    level: "community",
    label: "Community listing",
    tone: "neutral",
    explanation: `Listed in ${tool.sourceName ?? "a community directory"}. Imported with attribution; not installed or tested by Claude Atlas.`,
  };
}
