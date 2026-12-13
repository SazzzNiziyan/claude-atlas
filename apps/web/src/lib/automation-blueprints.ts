import { asc, eq } from "drizzle-orm";
import type { WorkflowStage } from "@/components/interactive/WorkflowVisualizer";
import { db } from "@/db";
import { automationBlueprints } from "@/db/schema";
import type { CatalogTool } from "@/lib/catalog";
import { AUTOMATION_BLUEPRINTS_PART_1 } from "./automation-blueprints-data-1";
import { AUTOMATION_BLUEPRINTS_PART_2 } from "./automation-blueprints-data-2";
import type {
  AutomationBlueprint,
  AutomationClaudeBuildConfig,
  AutomationDocReference,
  AutomationExpectedResults,
  AutomationImplementationStep,
  AutomationPrerequisites,
  AutomationRequiredTool,
  AutomationTroubleshootingItem,
  AutomationWhatItDoes,
  AutomationWorkflowStep,
  ResolvedAutomationTool,
} from "./automation-blueprints-types";

export * from "./automation-blueprints-types";

export const AUTOMATION_BLUEPRINTS: AutomationBlueprint[] = [
  ...AUTOMATION_BLUEPRINTS_PART_1,
  ...AUTOMATION_BLUEPRINTS_PART_2,
].sort((a, b) => a.sortOrder - b.sortOrder);

const BLUEPRINT_BY_SLUG = new Map<string, AutomationBlueprint>(
  AUTOMATION_BLUEPRINTS.map((bp) => [bp.slug, bp]),
);

function mapDbRowToBlueprint(
  row: typeof automationBlueprints.$inferSelect,
): AutomationBlueprint {
  const fallback = BLUEPRINT_BY_SLUG.get(row.slug);
  return {
    slug: row.slug,
    sortOrder: row.sortOrder,
    title: row.title,
    tagline: row.tagline,
    shortDescription: row.shortDescription,
    category: row.category,
    difficulty: row.difficulty,
    estimatedSetupMinutes: row.estimatedSetupMinutes,
    iconKey: row.iconKey as AutomationBlueprint["iconKey"],
    whatItDoes:
      (row.whatItDoes as unknown as AutomationWhatItDoes)?.problemSolved
        ? (row.whatItDoes as unknown as AutomationWhatItDoes)
        : (fallback?.whatItDoes ?? {
            problemSolved: row.shortDescription,
            whyNeeded: row.tagline,
            realWorldScenarios: [],
            whoBenefits: [],
            finalResult: "",
          }),
    workflowSteps:
      Array.isArray(row.workflowSteps) && row.workflowSteps.length > 0
        ? (row.workflowSteps as unknown as AutomationWorkflowStep[])
        : (fallback?.workflowSteps ?? []),
    requiredTools:
      Array.isArray(row.requiredTools) && row.requiredTools.length > 0
        ? (row.requiredTools as unknown as AutomationRequiredTool[])
        : (fallback?.requiredTools ?? []),
    prerequisites:
      (row.prerequisites as unknown as AutomationPrerequisites)?.mandatory
        ? (row.prerequisites as unknown as AutomationPrerequisites)
        : (fallback?.prerequisites ?? {
            mandatory: [],
            optional: [],
            securityRule: "",
          }),
    implementationSteps:
      Array.isArray(row.implementationSteps) && row.implementationSteps.length > 0
        ? (row.implementationSteps as unknown as AutomationImplementationStep[])
        : (fallback?.implementationSteps ?? []),
    claudeBuildConfig:
      (row.claudeBuildConfig as unknown as AutomationClaudeBuildConfig)?.howClaudeHelps
        ? (row.claudeBuildConfig as unknown as AutomationClaudeBuildConfig)
        : (fallback?.claudeBuildConfig ?? {
            howClaudeHelps: "",
            recommendedModels: "Claude Sonnet",
            expectedInput: "",
            expectedOutput: "",
            securityConsiderations: [],
            errorHandlingStrategy: "",
            testingRequirements: [],
            deploymentRequirements: [],
            promptGuidance: "",
          }),
    expectedResults:
      (row.expectedResults as unknown as AutomationExpectedResults)?.finalWorkflowSummary
        ? (row.expectedResults as unknown as AutomationExpectedResults)
        : (fallback?.expectedResults ?? {
            finalWorkflowSummary: "",
            expectedOutputArtifact: "",
            benefits: [],
            possibleExtensions: [],
            advancedImprovements: [],
          }),
    troubleshooting:
      Array.isArray(row.troubleshooting) && row.troubleshooting.length > 0
        ? (row.troubleshooting as unknown as AutomationTroubleshootingItem[])
        : (fallback?.troubleshooting ?? []),
    officialDocs:
      Array.isArray(row.officialDocs) && row.officialDocs.length > 0
        ? (row.officialDocs as unknown as AutomationDocReference[])
        : (fallback?.officialDocs ?? []),
    relatedTutorialSlugs:
      row.relatedTutorialSlugs?.length
        ? row.relatedTutorialSlugs
        : (fallback?.relatedTutorialSlugs ?? []),
    videoTopics:
      row.videoTopics?.length ? row.videoTopics : (fallback?.videoTopics ?? []),
    relatedBlueprintSlugs:
      row.relatedBlueprintSlugs?.length
        ? row.relatedBlueprintSlugs
        : (fallback?.relatedBlueprintSlugs ?? []),
  };
}

export async function listAutomationBlueprints(): Promise<{
  blueprints: AutomationBlueprint[];
  dbConnected: boolean;
}> {
  try {
    const rows = await db
      .select()
      .from(automationBlueprints)
      .where(eq(automationBlueprints.isPublished, true))
      .orderBy(asc(automationBlueprints.sortOrder));

    if (rows.length > 0) {
      return {
        blueprints: rows.map(mapDbRowToBlueprint),
        dbConnected: true,
      };
    }
    return { blueprints: AUTOMATION_BLUEPRINTS, dbConnected: true };
  } catch {
    return { blueprints: AUTOMATION_BLUEPRINTS, dbConnected: false };
  }
}

export async function getAutomationBlueprintBySlug(
  slug: string,
): Promise<AutomationBlueprint | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  try {
    const [row] = await db
      .select()
      .from(automationBlueprints)
      .where(eq(automationBlueprints.slug, normalized))
      .limit(1);
    if (row && row.isPublished) {
      return mapDbRowToBlueprint(row);
    }
  } catch {
    // Fall back to static verified blueprints when DB is unavailable
  }

  return BLUEPRINT_BY_SLUG.get(normalized) ?? null;
}

/**
 * Resolve each blueprint's required tools against live Marketly catalog records.
 * Returns `/discover/${tool.slug}` whenever an exact catalog entry exists.
 */
export function resolveBlueprintToolsWithMarketly(
  blueprint: AutomationBlueprint,
  allTools: CatalogTool[],
): ResolvedAutomationTool[] {
  const bySlug = new Map<string, CatalogTool>();
  for (const t of allTools) {
    bySlug.set(t.slug, t);
  }

  return blueprint.requiredTools.map((req) => {
    const exactTool = req.marketlySlug ? bySlug.get(req.marketlySlug) ?? null : null;
    if (exactTool) {
      return {
        ...req,
        marketlyTool: exactTool,
        marketlyHref: `/discover/${exactTool.slug}`,
      };
    }

    if (req.marketlySearchQuery) {
      const q = req.marketlySearchQuery.toLowerCase();
      const matched =
        allTools.find(
          (t) =>
            t.slug.toLowerCase() === q ||
            t.name.toLowerCase().includes(q) ||
            t.tags.some((tg) => tg.toLowerCase() === q),
        ) ?? null;
      return {
        ...req,
        marketlyTool: matched,
        marketlyHref: matched
          ? `/discover/${matched.slug}`
          : `/discover?q=${encodeURIComponent(req.marketlySearchQuery)}`,
      };
    }

    return {
      ...req,
      marketlyTool: null,
      marketlyHref: null,
    };
  });
}

export function toWorkflowVisualizerStages(
  blueprint: AutomationBlueprint,
): WorkflowStage[] {
  return blueprint.workflowSteps.map((step) => ({
    id: step.id,
    title: step.title,
    role: step.summary,
    whyMatters: step.triggerConditions
      ? `Trigger: ${step.triggerConditions}`
      : undefined,
    modelRecommendation: step.modelRecommendation ?? "Claude",
    toolsAndSkills: [
      step.nodeType.replace("_", " ").toUpperCase(),
      ...(step.aiOperation ? ["AI Operation"] : ["Deterministic"]),
    ],
    promptFocus: step.aiOperation ?? step.processingStep,
    qualityGate: step.errorHandling,
    instructions: [
      `Input: ${step.inputData}`,
      `Processing: ${step.processingStep}`,
      ...(step.conditionalBranches?.length
        ? [`Branches: ${step.conditionalBranches.join(" | ")}`]
        : []),
      `Output: ${step.outputData}`,
    ],
    dependsOn: step.dependsOn,
    marketlyQuery: step.marketlyQuery,
  }));
}
