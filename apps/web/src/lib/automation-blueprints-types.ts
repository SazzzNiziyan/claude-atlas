import type { CatalogTool } from "@/lib/catalog";

export type AutomationDifficulty = "beginner" | "intermediate" | "advanced";

export type WorkflowNodeKind =
  | "trigger"
  | "collect"
  | "process"
  | "ai"
  | "branch"
  | "action"
  | "notify"
  | "error_handler";

export type AutomationIconKey =
  | "workflow"
  | "zap"
  | "webhook"
  | "globe"
  | "mail"
  | "filetext"
  | "refresh"
  | "bot"
  | "clock"
  | "database"
  | "usercheck";

export interface AutomationWhatItDoes {
  problemSolved: string;
  whyNeeded: string;
  realWorldScenarios: string[];
  whoBenefits: string[];
  finalResult: string;
}

export interface AutomationWorkflowStep {
  id: string;
  order: number;
  title: string;
  nodeType: WorkflowNodeKind;
  summary: string;
  triggerConditions?: string;
  inputData: string;
  processingStep: string;
  aiOperation?: string;
  conditionalBranches?: string[];
  outputData: string;
  errorHandling: string;
  modelRecommendation?: string;
  dependsOn?: string[];
  marketlyQuery?: string;
}

export interface AutomationRequiredTool {
  id: string;
  name: string;
  kind: "tool" | "api" | "mcp" | "plugin" | "connector" | "skill" | "framework" | "sdk" | "service";
  roleInAutomation: string;
  whyRequired: string;
  mandatory: boolean;
  pricingLabel: string;
  officialUrl: string;
  configRequirements: string;
  marketlySlug?: string;
  marketlySearchQuery?: string;
}

export interface ResolvedAutomationTool extends AutomationRequiredTool {
  marketlyTool: CatalogTool | null;
  marketlyHref: string | null;
}

export interface AutomationPrerequisiteItem {
  category: string;
  item: string;
  detail: string;
}

export interface AutomationPrerequisites {
  mandatory: AutomationPrerequisiteItem[];
  optional: AutomationPrerequisiteItem[];
  securityRule: string;
}

export interface AutomationImplementationStep {
  stepNumber: number;
  id: string;
  title: string;
  whatToDo: string;
  toolToUse: string;
  whereToPerform: string;
  configurationInstructions: string[];
  apiEndpointOrSetting?: string;
  codeSnippet?: {
    language: string;
    label: string;
    code: string;
  };
  expectedResult: string;
  commonMistakes: string[];
}

export interface AutomationClaudeBuildConfig {
  howClaudeHelps: string;
  recommendedModels: string;
  expectedInput: string;
  expectedOutput: string;
  securityConsiderations: string[];
  errorHandlingStrategy: string;
  testingRequirements: string[];
  deploymentRequirements: string[];
  promptGuidance: string;
}

export interface AutomationExpectedResults {
  finalWorkflowSummary: string;
  expectedOutputArtifact: string;
  benefits: string[];
  possibleExtensions: string[];
  advancedImprovements: string[];
}

export interface AutomationTroubleshootingItem {
  error: string;
  cause: string;
  solution: string;
}

export interface AutomationDocReference {
  label: string;
  url: string;
  source: string;
}

export interface AutomationBlueprint {
  slug: string;
  sortOrder: number;
  title: string;
  tagline: string;
  shortDescription: string;
  category: string;
  difficulty: AutomationDifficulty;
  estimatedSetupMinutes: number;
  iconKey: AutomationIconKey;
  whatItDoes: AutomationWhatItDoes;
  workflowSteps: AutomationWorkflowStep[];
  requiredTools: AutomationRequiredTool[];
  prerequisites: AutomationPrerequisites;
  implementationSteps: AutomationImplementationStep[];
  claudeBuildConfig: AutomationClaudeBuildConfig;
  expectedResults: AutomationExpectedResults;
  troubleshooting: AutomationTroubleshootingItem[];
  officialDocs: AutomationDocReference[];
  relatedTutorialSlugs: string[];
  videoTopics: string[];
  relatedBlueprintSlugs: string[];
}

/**
 * Assemble a structured, automation-specific implementation prompt that users can
 * copy into Claude Code / Claude Desktop / Claude.ai (or submit to the Atlas Assistant).
 */
export function buildClaudeAutomationPrompt(
  blueprint: AutomationBlueprint,
  options?: { targetStack?: string; environmentNotes?: string },
): string {
  const stackLine = options?.targetStack?.trim()
    ? `Preferred target stack / runtime: ${options.targetStack.trim()}`
    : `Recommended models & stack: ${blueprint.claudeBuildConfig.recommendedModels}`;
  const envLine = options?.environmentNotes?.trim()
    ? `\nAdditional environment constraints:\n${options.environmentNotes.trim()}\n`
    : "";

  const workflowLines = blueprint.workflowSteps
    .map(
      (s) =>
        `  ${s.order}. [${s.nodeType.toUpperCase()}] ${s.title}: ${s.summary}\n     - Input: ${s.inputData}\n     - Processing: ${s.processingStep}${s.aiOperation ? `\n     - AI Operation: ${s.aiOperation}` : ""}${s.conditionalBranches?.length ? `\n     - Branches: ${s.conditionalBranches.join(" | ")}` : ""}\n     - Output: ${s.outputData}\n     - Error Handling: ${s.errorHandling}`,
    )
    .join("\n");

  const toolLines = blueprint.requiredTools
    .map(
      (t) =>
        `  - ${t.name} (${t.mandatory ? "Mandatory" : "Optional"} · ${t.kind}): ${t.roleInAutomation} | Config: ${t.configRequirements}`,
    )
    .join("\n");

  const mandatoryPrereqs = blueprint.prerequisites.mandatory
    .map((p) => `  - [${p.category}] ${p.item}: ${p.detail}`)
    .join("\n");

  const securityLines = blueprint.claudeBuildConfig.securityConsiderations
    .map((s) => `  - ${s}`)
    .join("\n");

  const testLines = blueprint.claudeBuildConfig.testingRequirements
    .map((t) => `  - ${t}`)
    .join("\n");

  const deployLines = blueprint.claudeBuildConfig.deploymentRequirements
    .map((d) => `  - ${d}`)
    .join("\n");

  return [
    `You are acting as my Principal Automation & GenAI Engineer. Help me design, implement, test, and securely deploy the following automation: "${blueprint.title}".`,
    "",
    `## 1. Automation Objective`,
    `${blueprint.tagline}`,
    `Problem solved: ${blueprint.whatItDoes.problemSolved}`,
    `${stackLine}`,
    envLine.trimEnd(),
    `## 2. Complete Step-by-Step Workflow`,
    workflowLines,
    "",
    `## 3. Required Tools & Integrations`,
    toolLines,
    "",
    `## 4. Mandatory Prerequisites & Environment`,
    mandatoryPrereqs,
    "",
    `## 5. Expected Input & Output Contracts`,
    `- Expected Input: ${blueprint.claudeBuildConfig.expectedInput}`,
    `- Expected Output: ${blueprint.claudeBuildConfig.expectedOutput}`,
    "",
    `## 6. Security & Credential Boundaries`,
    `- Core Rule: ${blueprint.prerequisites.securityRule}`,
    securityLines,
    "",
    `## 7. Error Handling Strategy`,
    `${blueprint.claudeBuildConfig.errorHandlingStrategy}`,
    "",
    `## 8. Testing & Verification Requirements`,
    testLines,
    "",
    `## 9. Deployment Requirements`,
    deployLines,
    "",
    `## 10. What to Produce First`,
    `${blueprint.claudeBuildConfig.promptGuidance}`,
    `Generate step-by-step build instructions, complete runnable implementation code, environment variable templates (.env.example without real secrets), and concrete verification tests before assuming the automation works.`,
  ]
    .filter((line) => line !== undefined)
    .join("\n");
}
