import { describe, expect, it } from "vitest";
import {
  AUTOMATION_BLUEPRINTS,
  buildClaudeAutomationPrompt,
  getAutomationBlueprintBySlug,
  resolveBlueprintToolsWithMarketly,
} from "@/lib/automation-blueprints";
import { AUTOMATION_DISCIPLINES } from "@/lib/build-disciplines";
import { listPublishedToolsIncluding } from "@/lib/catalog";

describe("Automated Studio Blueprints & Builder", () => {
  it("provides dedicated blueprints for all 11 existing automation disciplines", async () => {
    expect(AUTOMATION_BLUEPRINTS).toHaveLength(11);
    const expectedSlugs = AUTOMATION_DISCIPLINES.map((d) => d.id);
    const blueprintSlugs = AUTOMATION_BLUEPRINTS.map((bp) => bp.slug);
    expect(blueprintSlugs).toEqual(expectedSlugs);

    for (const slug of expectedSlugs) {
      const bp = await getAutomationBlueprintBySlug(slug);
      expect(bp).not.toBeNull();
      expect(bp!.workflowSteps.length).toBeGreaterThanOrEqual(3);
      expect(bp!.requiredTools.length).toBeGreaterThanOrEqual(3);
      expect(bp!.prerequisites.mandatory.length).toBeGreaterThanOrEqual(2);
      expect(bp!.implementationSteps.length).toBeGreaterThanOrEqual(3);
      expect(bp!.troubleshooting.length).toBeGreaterThanOrEqual(1);
      expect(bp!.officialDocs.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("gives each automation its own specific prompt, workflow, and implementation steps", () => {
    const prompts = new Set<string>();
    const stepTitles = new Set<string>();

    for (const bp of AUTOMATION_BLUEPRINTS) {
      const prompt = buildClaudeAutomationPrompt(bp);
      expect(prompt).toContain(bp.title);
      expect(prompt).toContain(bp.whatItDoes.problemSolved);
      expect(prompt).toContain(bp.prerequisites.securityRule);
      prompts.add(prompt);
      stepTitles.add(bp.implementationSteps.map((s) => s.title).join("|"));
    }

    expect(prompts.size).toBe(11);
    expect(stepTitles.size).toBe(11);
  });

  it("resolves every required tool marketlySlug to a verified Marketly catalog entry", async () => {
    const referenced = AUTOMATION_BLUEPRINTS.flatMap((bp) => bp.requiredTools.map((t) => t.marketlySlug ?? ""));
    const { tools } = await listPublishedToolsIncluding(referenced);
    expect(tools.length).toBeGreaterThan(100);

    for (const bp of AUTOMATION_BLUEPRINTS) {
      const resolved = resolveBlueprintToolsWithMarketly(bp, tools);
      for (const tool of resolved) {
        if (tool.marketlySlug) {
          expect(tool.marketlyTool).not.toBeNull();
          expect(tool.marketlyHref).toBe(`/discover/${tool.marketlySlug}`);
        }
      }
      // Every automation connects at least 2 tools to real Marketly product pages
      const marketlyLinkedCount = resolved.filter((t) => t.marketlyTool !== null).length;
      expect(marketlyLinkedCount).toBeGreaterThanOrEqual(2);
    }
  });
});
