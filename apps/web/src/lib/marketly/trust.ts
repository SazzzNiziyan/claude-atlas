import type { CatalogTool } from "@/lib/catalog";
import { getOriginBadgeLabel } from "@/lib/resource-links";

export type TrustLevel = "official" | "community" | "unverified";

export interface TrustInfo {
  level: TrustLevel;
  label: string;
  tone: "terracotta" | "neutral" | "warning";
  explanation: string;
}

type TrustInput = Pick<CatalogTool, "isOfficial" | "originKind" | "sourceName"> &
  Partial<Pick<CatalogTool, "publisherVerification" | "verificationEvidence">>;

/**
 * Evidence-based publisher classification:
 *  - Official: verifiable evidence the publisher is the authentic owner (platform
 *    organisation, MCP Registry domain-verified namespace, GitHub-verified
 *    organisation, or Anthropic's official marketplace).
 *  - Community: publisher identity is known (e.g. a GitHub account) but not an
 *    official vendor publication.
 *  - Unverified: no evidence of publisher identity.
 * Never inferred from popularity. Claude Atlas does not test or audit listings.
 */
export function getTrustInfo(tool: TrustInput): TrustInfo {
  const level: TrustLevel =
    tool.publisherVerification ??
    (tool.isOfficial ? "official" : tool.originKind === "user_submitted" ? "unverified" : "community");
  const evidence = tool.verificationEvidence?.[0]?.detail;
  if (level === "official") {
    return {
      level,
      label: getOriginBadgeLabel(true, tool.originKind),
      tone: "terracotta",
      explanation: `${evidence ?? `Published in an official source${tool.sourceName ? ` (${tool.sourceName})` : ""}.`} Not installed or security-reviewed by Claude Atlas.`,
    };
  }
  if (level === "community") {
    return {
      level,
      label: "Community",
      tone: "neutral",
      explanation: `${evidence ?? `Listed in ${tool.sourceName ?? "a community directory"}.`} Publisher identity is known but this is not an official vendor publication.`,
    };
  }
  return {
    level,
    label: tool.originKind === "user_submitted" ? "Member submission" : "Unverified",
    tone: "warning",
    explanation:
      tool.originKind === "user_submitted"
        ? "Submitted by a Claude Atlas member and approved by a moderator. Publisher not verified."
        : `${evidence ?? "Listed by a third-party directory."} No evidence of the publisher's identity was found.`,
  };
}
