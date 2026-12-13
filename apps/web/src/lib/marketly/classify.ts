/**
 * Deterministic, explainable Marketly category classification.
 *
 * Topic sections (Skills, MCP Servers, Plugins) use keyword rules from
 * taxonomy.ts matched against a resource's name, tags, tagline and description.
 * Matches in the name or tags count double. A resource belongs to every category
 * it matches (so category filters never drop it); UIs show the strongest
 * DISPLAY_CATEGORIES. The
 * "Others" section is classified strictly by resource type.
 *
 * This is automated rule-based tagging, not editorial review; the UI says so.
 */
import type { CatalogTool } from "@/lib/catalog";
import {
  MARKETLY_SECTIONS,
  TAG_CATEGORY_ALIASES,
  TOPIC_CATEGORIES,
  TYPE_CATEGORIES,
  sectionForToolType,
  type MarketlySectionId,
} from "@/lib/marketly/taxonomy";

/** How many categories cards display; filtering always uses every match. */
export const DISPLAY_CATEGORIES = 3;

export type ClassifiableTool = Pick<CatalogTool, "name" | "tagline" | "description" | "tags" | "toolType">;

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compileTerm(term: string): RegExp {
  const prefix = term.endsWith("*");
  const body = escapeRegex(prefix ? term.slice(0, -1) : term);
  // Word-ish boundaries that also work for terms like ".net", "c#" and "next.js".
  return new RegExp(`(?<![a-z0-9])${body}${prefix ? "[a-z]*" : ""}(?![a-z0-9])`, "i");
}

const COMPILED: Record<string, RegExp[]> = Object.fromEntries(
  Object.values(TOPIC_CATEGORIES).map((c) => [c.slug, c.terms.map(compileTerm)]),
);
const COMPILED_STRONG_ONLY: Record<string, RegExp[]> = Object.fromEntries(
  Object.values(TOPIC_CATEGORIES).map((c) => [c.slug, (c.strongOnly ?? []).map(compileTerm)]),
);

/** Category for resources that match no rule, so they stay discoverable. */
export const UNCATEGORIZED = "uncategorized";

export interface CategoryMatch {
  slug: string;
  score: number;
  matchedTerms: string[];
}

function scoreCategory(slug: string, strong: string, weak: string, tags: string[]): CategoryMatch | null {
  const patterns = COMPILED[slug];
  const terms = TOPIC_CATEGORIES[slug]?.terms ?? [];
  if (!patterns) return null;
  let score = 0;
  const matched: string[] = [];
  for (const tag of tags) {
    if (TAG_CATEGORY_ALIASES[tag] === slug) {
      score += 2;
      matched.push(`tag:${tag}`);
    }
  }
  const strongOnlyTerms = TOPIC_CATEGORIES[slug]?.strongOnly ?? [];
  COMPILED_STRONG_ONLY[slug]?.forEach((re, i) => {
    if (re.test(strong)) {
      score += 2;
      matched.push(strongOnlyTerms[i]);
    }
  });
  patterns.forEach((re, i) => {
    if (re.test(strong)) {
      score += 2;
      matched.push(terms[i]);
    } else if (re.test(weak)) {
      score += 1;
      matched.push(terms[i]);
    }
  });
  return score > 0 ? { slug, score, matchedTerms: matched } : null;
}

/** Ordered category matches (strongest first) for a tool within its own section. */
export function classifyTool(tool: ClassifiableTool): { section: MarketlySectionId; matches: CategoryMatch[] } {
  const sectionId = sectionForToolType(tool.toolType);
  const section = MARKETLY_SECTIONS[sectionId];

  if (section.classification === "type") {
    const typeCat = Object.values(TYPE_CATEGORIES).find((c) => c.toolTypes.includes(tool.toolType));
    return {
      section: sectionId,
      matches: typeCat ? [{ slug: typeCat.slug, score: 1, matchedTerms: [`type:${tool.toolType}`] }] : [],
    };
  }

  const tags = tool.tags.map((t) => t.toLowerCase());
  // Join with a separator so adjacent tags never form phrases ("plugin" + "development").
  const strong = [tool.name, ...tags].join(" | ").toLowerCase().replace(/[-_]/g, " ");
  const weak = `${tool.tagline} ${tool.description}`.toLowerCase();
  const order = section.groups.flatMap((g) => g.categories).filter((slug) => slug !== UNCATEGORIZED);

  const matches = order
    .map((slug) => scoreCategory(slug, strong, weak, tags))
    .filter((m): m is CategoryMatch => m !== null)
    // Stable: higher score first, then taxonomy order.
    .sort((a, b) => b.score - a.score || order.indexOf(a.slug) - order.indexOf(b.slug));

  if (matches.length === 0) {
    return { section: sectionId, matches: [{ slug: UNCATEGORIZED, score: 0, matchedTerms: [] }] };
  }
  return { section: sectionId, matches };
}

export function categorySlugsFor(tool: ClassifiableTool): string[] {
  return classifyTool(tool).matches.map((m) => m.slug);
}
