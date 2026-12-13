/**
 * Transparent, configurable Marketly ranking ("Atlas Score").
 *
 * The score is computed by Claude Atlas from listed metadata. It is NOT an
 * external rating, a security audit or evidence that a resource was tested.
 * There are no sponsored placements: nothing outside these weights changes the
 * organic order.
 *
 * Every signal is in [0, 1]; the score is sum(weight * signal), 0-100.
 * Signals without a data source are listed with weight 0 and `available: false`
 * so the UI can say what is missing instead of guessing.
 */
import type { CatalogTool } from "@/lib/catalog";
import { deriveMetrics } from "@/lib/marketly/metrics";

export type RankingSignalKey =
  | "publisher"
  | "sourceVerification"
  | "documentation"
  | "installability"
  | "compatibility"
  | "popularity"
  | "community"
  | "license"
  | "maintenance"
  | "securityReview";

export interface RankingSignalConfig {
  label: string;
  weight: number;
  description: string;
}

export const RANKING_WEIGHTS: Record<RankingSignalKey, RankingSignalConfig> = {
  publisher: {
    label: "Publisher authenticity",
    weight: 20,
    description: "Evidence-based publisher verification: Official 1.0, Community 0.6, Unverified 0.3 (see Publisher verification).",
  },
  sourceVerification: {
    label: "Source verification",
    weight: 10,
    description: "The listing and its canonical URL were confirmed at the source during sync. This is not a code or security review.",
  },
  documentation: {
    label: "Documentation",
    weight: 15,
    description: "Has a documentation link, a source repository, and a substantive description.",
  },
  installability: {
    label: "Install instructions",
    weight: 10,
    description: "The source provides an install command.",
  },
  compatibility: {
    label: "Compatibility data",
    weight: 5,
    description: "Number of supported surfaces recorded from the source (up to 3).",
  },
  popularity: {
    label: "Popularity",
    weight: 25,
    description: "GitHub stars or registry usage, log-scaled against 100,000. Zero when the source provides no metric.",
  },
  community: {
    label: "Claude Atlas community",
    weight: 10,
    description: "Average rating (weighted by number of ratings) and bookmarks from Claude Atlas members.",
  },
  license: {
    label: "License",
    weight: 5,
    description: "An SPDX license identifier is recorded.",
  },
  maintenance: {
    label: "Maintenance activity",
    weight: 0,
    description: "Not collected yet: upstream commit/release dates are not synced. Excluded from the score.",
  },
  securityReview: {
    label: "Security review",
    weight: 0,
    description: "Claude Atlas does not security-review listings. Excluded from the score.",
  },
};

export interface RankingBreakdownItem {
  key: RankingSignalKey;
  label: string;
  weight: number;
  signal: number;
  points: number;
  available: boolean;
  description: string;
}

export interface RankingResult {
  score: number;
  breakdown: RankingBreakdownItem[];
}

const POPULARITY_REFERENCE = 100_000;

function logScale(n: number | null): number {
  if (!n || n <= 0) return 0;
  return Math.min(1, Math.log10(n + 1) / Math.log10(POPULARITY_REFERENCE + 1));
}

export type RankableTool = Pick<
  CatalogTool,
  | "isOfficial"
  | "originKind"
  | "verificationStatus"
  | "docsUrl"
  | "repoUrl"
  | "description"
  | "installCommand"
  | "compatibility"
  | "popularityScore"
  | "sourceName"
  | "verifiedAt"
  | "averageRating"
  | "ratingCount"
  | "bookmarkCount"
  | "licenseSpdx"
> &
  Partial<Pick<CatalogTool, "githubStars" | "installCount" | "installCountSource" | "publisherVerification">>;

export function computeSignals(tool: RankableTool): Record<RankingSignalKey, { signal: number; available: boolean }> {
  const metrics = deriveMetrics(tool);
  const verification =
    tool.publisherVerification ?? (tool.isOfficial ? "official" : tool.originKind === "user_submitted" ? "unverified" : "community");
  const publisher = verification === "official" ? 1 : verification === "community" ? 0.6 : 0.3;
  const documentation =
    (tool.docsUrl ? 0.5 : 0) + (tool.repoUrl ? 0.3 : 0) + (tool.description.trim().length >= 120 ? 0.2 : 0);
  const surfaces = tool.compatibility.filter((c) => c.status !== "unsupported").length;
  const rating = Number(tool.averageRating) || 0;
  const community =
    0.7 * (rating / 5) * Math.min(1, tool.ratingCount / 5) + 0.3 * Math.min(1, tool.bookmarkCount / 10);

  return {
    publisher: { signal: publisher, available: true },
    sourceVerification: {
      signal: tool.verificationStatus === "verified" ? 1 : tool.verificationStatus === "pending" ? 0.3 : 0,
      available: true,
    },
    documentation: { signal: Math.min(1, documentation), available: true },
    installability: { signal: tool.installCommand ? 1 : 0, available: true },
    compatibility: { signal: Math.min(1, surfaces / 3), available: true },
    popularity: {
      signal: Math.max(logScale(metrics.githubStars), logScale(metrics.installs)),
      available: metrics.githubStars !== null || metrics.installs !== null,
    },
    community: { signal: community, available: tool.ratingCount > 0 || tool.bookmarkCount > 0 },
    license: { signal: tool.licenseSpdx ? 1 : 0, available: true },
    maintenance: { signal: 0, available: false },
    securityReview: { signal: 0, available: false },
  };
}

export function computeAtlasScore(
  tool: RankableTool,
  weights: Record<RankingSignalKey, RankingSignalConfig> = RANKING_WEIGHTS,
): RankingResult {
  const signals = computeSignals(tool);
  const breakdown = (Object.keys(weights) as RankingSignalKey[]).map((key) => {
    const cfg = weights[key];
    const { signal, available } = signals[key];
    return {
      key,
      label: cfg.label,
      weight: cfg.weight,
      signal,
      points: Math.round(cfg.weight * signal * 10) / 10,
      available,
      description: cfg.description,
    };
  });
  const total = breakdown.reduce((sum, b) => sum + b.weight * b.signal, 0);
  const maxWeight = breakdown.reduce((sum, b) => sum + b.weight, 0) || 1;
  return { score: Math.round((total / maxWeight) * 100), breakdown };
}
