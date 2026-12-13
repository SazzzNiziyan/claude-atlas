import type { AutomationBlueprint } from "./automation-blueprints-types";

export const AUTOMATION_BLUEPRINTS_PART_2: AutomationBlueprint[] = [
  // 7. Business Process Automation
  {
    slug: "business-process-automation",
    sortOrder: 7,
    title: "Business Process Automation",
    tagline: "Automate customer onboarding, incremental CRM enrichment, and executive reporting with audit trails.",
    shortDescription:
      "Connect HubSpot, Slack, Notion, and PostgreSQL through scoped Connectors—normalizing inbound account records, preventing null overwrites, and writing reversible audit snapshots.",
    category: "Business Ops",
    difficulty: "intermediate",
    estimatedSetupMinutes: 50,
    iconKey: "refresh",
    whatItDoes: {
      problemSolved:
        "Revenue, onboarding, and operations data gets fragmented across CRM records, Slack deal rooms, and Notion project pages, while naive sync scripts overwrite verified human-entered CRM fields with blank or stale values.",
      whyNeeded:
        "Enforcing non-destructive merge rules ('never overwrite verified non-null values with null'), scoped OAuth permissions, and before/after audit snapshots makes cross-tool business ops automation reliable.",
      realWorldScenarios: [
        "Onboarding new B2B customers: provisioning a Notion workspace checklist, posting a Slack kickoff summary, and updating HubSpot onboarding stage.",
        "Normalizing inbound lead/company metadata and detecting duplicate CRM accounts before insertion.",
        "Generating weekly Slack deal/operations digests grounded in real CRM + database metrics.",
      ],
      whoBenefits: [
        "RevOps, Customer Success, and Business Operations teams.",
        "Engineers maintaining internal CRM/Slack/Notion connectors.",
      ],
      finalResult:
        "An incremental CRM & workspace sync pipeline with deduplication, non-destructive field merging, Slack operational alerts, and full rollback audit logs in PostgreSQL.",
    },
    workflowSteps: [
      {
        id: "bp-1",
        order: 1,
        title: "Ingest Account or Deal Event",
        nodeType: "trigger",
        summary: "Trigger on closed-won CRM stage, onboarding form submission, or incremental 15-min cursor.",
        triggerConditions: "HubSpot stage transition OR incremental updatedAt > lastCursor query.",
        inputData: "companyId, domain, contactEmail, contractTier, notes.",
        processingStep: "Fetch current CRM record and check normalized domain key to detect existing duplicates.",
        outputData: "Source record + existing target CRM snapshot.",
        errorHandling: "Abort sync and log conflict if multiple matching company domains exist.",
        modelRecommendation: "Connector Webhook / Poll",
        marketlyQuery: "hubspot",
      },
      {
        id: "bp-2",
        order: 2,
        title: "Normalize & Enrich with Claude",
        nodeType: "ai",
        summary: "Standardize industry tags, onboarding checklist items, and kickoff brief from deal notes.",
        inputData: "Sanitized CRM notes + verified customer website/domain summary.",
        processingStep: "Invoke Claude Haiku with strict JSON schema; leave unverified fields null.",
        aiOperation: "Extract { normalizedIndustry, onboardingTrack, kickoffSummary, riskFlags[] }.",
        outputData: "Normalized enrichment DTO.",
        errorHandling: "Never invent headcount, ARR, or contacts not present in source records.",
        modelRecommendation: "Claude Haiku",
        dependsOn: ["bp-1"],
        marketlyQuery: "structured outputs",
      },
      {
        id: "bp-3",
        order: 3,
        title: "Non-Destructive Merge Check",
        nodeType: "branch",
        summary: "Compare candidate enrichment fields against existing verified CRM fields.",
        inputData: "Existing CRM record + candidate DTO.",
        processingStep: "Apply merge policy: keep existing human-verified field unless blank or explicitly stale.",
        conditionalBranches: [
          "Changes safe & non-destructive -> Apply incremental CRM + Notion updates",
          "Conflicting domain/tier detected -> Post conflict alert to #revops-review",
        ],
        outputData: "Minimal patch diff + pre-mutation snapshot.",
        errorHandling: "Never overwrite populated CRM values with null or empty strings.",
        modelRecommendation: "Deterministic Merge Diff",
        dependsOn: ["bp-2"],
        marketlyQuery: "hubspot",
      },
      {
        id: "bp-4",
        order: 4,
        title: "Update CRM, Notion & Slack",
        nodeType: "action",
        summary: "Apply patch to HubSpot, create Notion onboarding tracker, and notify customer channel.",
        inputData: "Minimal patch diff + kickoffSummary.",
        processingStep: "Execute scoped connector updates with idempotency keys.",
        outputData: "Updated HubSpot ID, Notion page URL, Slack message timestamp.",
        errorHandling: "If Notion creation fails after CRM update, enqueue retry without re-running CRM write.",
        modelRecommendation: "Connectors",
        dependsOn: ["bp-3"],
        marketlyQuery: "notion",
      },
      {
        id: "bp-5",
        order: 5,
        title: "Persist Before/After Audit Snapshot",
        nodeType: "notify",
        summary: "Record pre-update and post-update JSON snapshots in PostgreSQL for one-click rollback.",
        inputData: "beforeSnapshot, afterSnapshot, actor='bpa-sync-worker'.",
        processingStep: "Insert row into crm_sync_audit_logs.",
        outputData: "Committed audit log ID.",
        errorHandling: "Alert engineering if audit logging fails after external mutation.",
        modelRecommendation: "PostgreSQL",
        dependsOn: ["bp-4"],
        marketlyQuery: "postgres",
      },
    ],
    requiredTools: [
      {
        id: "tool-bp-hubspot",
        name: "HubSpot Sales Plugin",
        kind: "plugin",
        roleInAutomation: "Reads and updates CRM companies, contacts, and deal stages via scoped API integration.",
        whyRequired: "Provides canonical CRM record state and incremental sync endpoints.",
        mandatory: true,
        pricingLabel: "Freemium",
        officialUrl: "https://www.hubspot.com",
        configRequirements: "HubSpot Private App Token scoped strictly to crm.objects.companies/deals read+write.",
        marketlySlug: "plugin-hubspot-sales",
      },
      {
        id: "tool-bp-notion",
        name: "Notion Connector / MCP",
        kind: "connector",
        roleInAutomation: "Generates structured customer onboarding workspaces and action trackers.",
        whyRequired: "Turns CRM deal handoffs into repeatable customer-facing project boards.",
        mandatory: false,
        pricingLabel: "Freemium",
        officialUrl: "https://claude.com/marketplace/connectors/notion",
        configRequirements: "Notion Integration Token shared only with the Onboarding parent database.",
        marketlySlug: "claude-connectors-notion",
      },
      {
        id: "tool-bp-slack",
        name: "Slack Connector",
        kind: "connector",
        roleInAutomation: "Posts onboarding kickoff summaries and RevOps conflict alerts.",
        whyRequired: "Keeps account managers and onboarding specialists aligned without manual handoffs.",
        mandatory: true,
        pricingLabel: "Freemium",
        officialUrl: "https://claude.com/marketplace/connectors/slack",
        configRequirements: "Slack Bot Token with chat:write.",
        marketlySlug: "claude-connectors-slack",
      },
      {
        id: "tool-bp-prisma-pg",
        name: "PostgreSQL / Prisma",
        kind: "plugin",
        roleInAutomation: "Stores sync cursors, deduplication keys, and before/after rollback audit logs.",
        whyRequired: "Makes incremental sync restart-safe and reversible.",
        mandatory: true,
        pricingLabel: "Open Source",
        officialUrl: "https://prisma.io",
        configRequirements: "DATABASE_URL + crm_sync_audit_logs table.",
        marketlySlug: "plugin-prisma",
      },
    ],
    prerequisites: {
      mandatory: [
        { category: "CRM", item: "HubSpot Sandbox / Test Portal", detail: "Always dry-run sync logic against sandbox records before production." },
        { category: "OAuth Scopes", item: "Least-Privilege Connector Tokens", detail: "Avoid global admin API keys; restrict to required objects." },
        { category: "Database", item: "PostgreSQL Audit Store", detail: "Stores before/after JSON snapshots and sync watermarks." },
      ],
      optional: [
        { category: "Docs", item: "Notion Onboarding Template DB", detail: "Parent database for automated client onboarding checklists." },
      ],
      securityRule:
        "Use HubSpot sandbox portals for testing, enforce least-privilege OAuth scopes, and never permit automated syncs to delete records or overwrite verified fields with null.",
    },
    implementationSteps: [
      {
        stepNumber: 1,
        id: "bp-step-1",
        title: "Create Audit & Sync Cursor Schema in PostgreSQL",
        whatToDo: "Add tables storing the last successful incremental sync timestamp and before/after JSON snapshots.",
        toolToUse: "PostgreSQL / Drizzle",
        whereToPerform: "db/migrations/crm_sync_audit.sql",
        configurationInstructions: [
          "Include entity_id, source_system, before_state jsonb, after_state jsonb, and created_at.",
          "Index on (source_system, entity_id, created_at DESC) for fast rollback queries.",
        ],
        expectedResult: "Every CRM mutation has an auditable, reversible record.",
        commonMistakes: ["Mutating CRM records in place without saving the previous field values."],
      },
      {
        stepNumber: 2,
        id: "bp-step-2",
        title: "Implement Non-Destructive Merge Helper",
        whatToDo: "Write a deterministic diff function that ignores null/empty candidate fields and preserves locked CRM attributes.",
        toolToUse: "TypeScript / Python",
        whereToPerform: "src/bpa/merge-diff.ts",
        configurationInstructions: [
          "Skip any key where candidate[key] === null || candidate[key] === ''.",
          "Maintain a protectedFields set (e.g. account_owner_id, billing_email) that automation never overwrites automatically.",
        ],
        codeSnippet: {
          language: "typescript",
          label: "Safe Incremental Merge Patch",
          code: `const PROTECTED_FIELDS = new Set(["account_owner_id", "billing_email", "contract_value"]);

export function computeSafePatch(
  existing: Record<string, string | null>,
  candidate: Record<string, string | null>,
): Record<string, string> {
  const patch: Record<string, string> = {};
  for (const [key, nextVal] of Object.entries(candidate)) {
    if (!nextVal || !nextVal.trim()) continue; // never overwrite with null/empty
    if (PROTECTED_FIELDS.has(key) && existing[key]) continue;
    if (existing[key] !== nextVal.trim()) {
      patch[key] = nextVal.trim();
    }
  }
  return patch;
}`,
        },
        expectedResult: "Empty or partial enrichments cannot erase existing CRM data.",
        commonMistakes: ["Sending full object PUT payloads instead of minimal PATCH diffs."],
      },
      {
        stepNumber: 3,
        id: "bp-step-3",
        title: "Generate Kickoff Summary & Notion Checklist",
        whatToDo: "Use Claude Haiku to summarize deal handoff notes into a clean Slack briefing and Notion checklist.",
        toolToUse: "Anthropic SDK + Notion/Slack Connectors",
        whereToPerform: "src/bpa/onboarding-handoff.ts",
        configurationInstructions: [
          "Check if a Notion page already exists for companyId before creating a new one.",
          "Post Slack summary with direct HubSpot + Notion links.",
        ],
        expectedResult: "Onboarding teams receive an actionable kickoff workspace within seconds of deal close.",
        commonMistakes: ["Creating duplicate Notion boards if the webhook fires twice."],
      },
      {
        stepNumber: 4,
        id: "bp-step-4",
        title: "Dry-Run Against HubSpot Sandbox",
        whatToDo: "Run the sync with DRY_RUN=true against sandbox records and inspect computed patches before enabling writes.",
        toolToUse: "CLI Dry-Run Flag",
        whereToPerform: "Terminal / CI",
        configurationInstructions: [
          "Log every computed patch diff without calling HubSpot PATCH.",
          "Confirm 0 protected fields appear in any patch.",
        ],
        expectedResult: "Verified dry-run output before touching production CRM data.",
        commonMistakes: ["Running initial backfill directly against production contacts."],
      },
    ],
    claudeBuildConfig: {
      howClaudeHelps:
        "Claude generates the PostgreSQL audit/cursor schema, non-destructive merge helper, HubSpot/Notion/Slack connector wiring, and dry-run verification harness.",
      recommendedModels: "Claude Haiku (handoff summarization & field normalization)",
      expectedInput: "CRM deal/company record + handoff notes + existing target snapshot.",
      expectedOutput: "Minimal non-destructive CRM patch, Notion onboarding page, Slack kickoff message, and audit row.",
      securityConsiderations: [
        "Scope OAuth tokens to minimum required CRM objects.",
        "Protect billing/owner fields from automated overwrite.",
        "Always run DRY_RUN mode on sandbox before production.",
      ],
      errorHandlingStrategy:
        "Save before/after state per step, abort on duplicate domain ambiguity, and avoid re-creating Notion pages using idempotent external IDs.",
      testingRequirements: [
        "Verify null candidate fields never appear in computed patch.",
        "Verify protected fields remain untouched when already populated.",
      ],
      deploymentRequirements: [
        "Store connector tokens in vault/env and alert #revops-alerts on consecutive sync errors.",
      ],
      promptGuidance:
        "Build the audit schema, safe merge helper, sandbox dry-run script, and connector orchestration.",
    },
    expectedResults: {
      finalWorkflowSummary: "CRM Event -> Claude Normalization -> Safe Non-Destructive Diff -> Scoped CRM/Notion/Slack Updates -> Audit Snapshot.",
      expectedOutputArtifact: "Reversible, duplicate-safe business operations automation across CRM, docs, and chat.",
      benefits: ["Zero accidental CRM data loss.", "Consistent customer handoffs with full audit trail."],
      possibleExtensions: ["Connect Atlassian Jira for automated customer implementation tickets."],
      advancedImprovements: ["Add automated weekly reconciliation job detecting drift between HubSpot and billing DB."],
    },
    troubleshooting: [
      {
        error: "HubSpot returns 409 Conflict on company domain creation",
        cause: "Domain already exists under a slightly different record without canonical lowercase matching.",
        solution: "Lowercase and strip www./protocol from domains before searching existing CRM companies.",
      },
    ],
    officialDocs: [
      { label: "Notion Connector Guide", url: "https://claude.com/marketplace/connectors/notion", source: "Claude Marketplace" },
      { label: "Slack Connector Guide", url: "https://claude.com/marketplace/connectors/slack", source: "Claude Marketplace" },
    ],
    relatedTutorialSlugs: ["n8n-multi-agent-business-automation"],
    videoTopics: ["n8n", "claude-skills"],
    relatedBlueprintSlugs: ["n8n-workflows", "human-in-the-loop", "data-synchronisation"],
  },

  // 8. Multi-Agent Automation
  {
    slug: "multi-agent-automation",
    sortOrder: 8,
    title: "Multi-Agent Automation",
    tagline: "Orchestrate discovery, verification, and synthesis agents with LangGraph checkpoints and HITL.",
    shortDescription:
      "Design a stateful LangGraph StateGraph separating read-only researcher nodes, deterministic validation, PostgresSaver checkpoints, bounded iteration limits, and moderator interrupt() approval before publication.",
    category: "Multi-Agent Systems",
    difficulty: "advanced",
    estimatedSetupMinutes: 75,
    iconKey: "bot",
    whatItDoes: {
      problemSolved:
        "Single monolithic prompts degrade when asked to simultaneously search external docs, verify URLs, detect duplicates, classify taxonomies, and publish to production databases—leading to context rot and unverified writes.",
      whyNeeded:
        "Decomposing work into specialized LangGraph nodes with typed Pydantic state, read-only permissions for research agents, bounded recursion limits, and a mandatory interrupt() human approval node provides true production reliability.",
      realWorldScenarios: [
        "Automated ecosystem resource discovery: fetching candidates -> extracting metadata -> verifying URLs -> moderating -> publishing to PostgreSQL + pgvector.",
        "Deep technical research pipelines splitting read-only subagent retrieval from citation-checked synthesis.",
        "Multi-stage engineering triage where research, reproduction, and patch proposal run as distinct checkpointed states.",
      ],
      whoBenefits: [
        "GenAI and AI Platform Engineers building stateful multi-step agents.",
        "Teams implementing LangGraph + LangSmith observability in production.",
      ],
      finalResult:
        "A checkpointed LangGraph state machine persisted in PostgreSQL (`PostgresSaver`), traced in LangSmith, bounded by iteration limits, and incapable of mutating production catalogs without human approval.",
    },
    workflowSteps: [
      {
        id: "ma-1",
        order: 1,
        title: "Initialize Typed Graph State",
        nodeType: "trigger",
        summary: "Create durable thread_id in PostgresSaver with bounded max_iterations counter.",
        triggerConditions: "Admin discovery request or A2A task dispatch.",
        inputData: "candidateUrl, query, triggeredById, threadId.",
        processingStep: "Validate candidateUrl against SSRF rules and initialize DiscoveryState.",
        outputData: "Persisted initial LangGraph checkpoint.",
        errorHandling: "Reject private network URLs immediately before invoking any node.",
        modelRecommendation: "LangGraph + Pydantic",
        marketlyQuery: "langgraph",
      },
      {
        id: "ma-2",
        order: 2,
        title: "Read-Only Research Node",
        nodeType: "collect",
        summary: "Fetch permitted metadata from official APIs/GitHub with zero database write permissions.",
        inputData: "Validated URL + source policy.",
        processingStep: "Execute SSRF-safe bounded HTTP fetch and extract structured readme/package metadata.",
        outputData: "Evidence bundle + provenance URLs.",
        errorHandling: "Respect robots/rate limits; mark unreachable origins as failed cleanly.",
        modelRecommendation: "Read-Only Python Tools",
        dependsOn: ["ma-1"],
        marketlyQuery: "mcp",
      },
      {
        id: "ma-3",
        order: 3,
        title: "Claude Classification & Duplicate Check",
        nodeType: "ai",
        summary: "Classify candidate category/type and check for canonical URL or repository duplicates.",
        inputData: "Evidence bundle + existing catalog index.",
        processingStep: "Run Claude Haiku structured classification + deterministic URL canonicalization.",
        aiOperation: "Assign resource type, category, and confidence evidence without inventing missing fields.",
        outputData: "Normalized candidate record + duplicate flags.",
        errorHandling: "Increment retry counter; halt cleanly if recursion_limit approaches ceiling.",
        modelRecommendation: "Claude Haiku",
        dependsOn: ["ma-2"],
        marketlyQuery: "langgraph",
      },
      {
        id: "ma-4",
        order: 4,
        title: "Human Approval Interrupt Gate",
        nodeType: "branch",
        summary: "Call LangGraph interrupt() and persist candidate into review_queues until moderator signs off.",
        inputData: "Normalized candidate + source evidence.",
        processingStep: "Insert pending review_queues row and suspend graph state via interrupt().",
        conditionalBranches: [
          "Moderator RBAC approves -> Resume graph to Publish & Index",
          "Moderator rejects -> Close thread as rejected and log audit decision",
        ],
        outputData: "Resumed approval command with reviewer_id.",
        errorHandling: "Require moderator/admin RBAC session on resume endpoint (403 otherwise).",
        modelRecommendation: "PostgresSaver HITL",
        dependsOn: ["ma-3"],
        marketlyQuery: "agent",
      },
      {
        id: "ma-5",
        order: 5,
        title: "Publish & Index Vector Chunks",
        nodeType: "action",
        summary: "Commit approved record to PostgreSQL, generate embeddings, and record LangSmith trace.",
        inputData: "Approved candidate payload.",
        processingStep: "Upsert tool/knowledge row, index chunks in pgvector, and write audit_logs entry.",
        outputData: "Published canonical record + LangSmith trace URL.",
        errorHandling: "Wrap DB write in transaction so partial index state cannot occur.",
        modelRecommendation: "PostgreSQL + LangSmith",
        dependsOn: ["ma-4"],
        marketlyQuery: "postgres",
      },
    ],
    requiredTools: [
      {
        id: "tool-ma-langgraph",
        name: "LangGraph & LangChain MCP Adapters",
        kind: "framework",
        roleInAutomation: "Executes stateful multi-node graphs with PostgresSaver checkpoints and interrupt() HITL pauses.",
        whyRequired: "Provides deterministic edge transitions, bounded cycles, and resumable state across restarts.",
        mandatory: true,
        pricingLabel: "Open Source",
        officialUrl: "https://github.com/langchain-ai/langchain-mcp-adapters",
        configRequirements: "langgraph, langchain-anthropic, langgraph-checkpoint-postgres.",
        marketlySlug: "cm-mcp-langchain-mcp-adapters",
      },
      {
        id: "tool-ma-agent-sdk",
        name: "Claude Agent SDK (Python / TypeScript)",
        kind: "sdk",
        roleInAutomation: "Powers tool-calling agent loops and subagent isolation with explicit permission hooks.",
        whyRequired: "Official Anthropic agent runtime patterns for tool scoping and subagent delegation.",
        mandatory: true,
        pricingLabel: "Open Source",
        officialUrl: "https://github.com/anthropics/claude-agent-sdk-python",
        configRequirements: "ANTHROPIC_API_KEY + scoped tool definitions.",
        marketlySlug: "gh-anthropics-claude-agent-sdk-python",
      },
      {
        id: "tool-ma-postgres",
        name: "PostgreSQL + pgvector",
        kind: "mcp",
        roleInAutomation: "Persists LangGraph checkpoints, review_queues rows, and RAG document embeddings.",
        whyRequired: "Enables durable pause/resume across server restarts and vector indexing.",
        mandatory: true,
        pricingLabel: "Open Source",
        officialUrl: "https://github.com/crystaldba/postgres-mcp",
        configRequirements: "DATABASE_URL with pgvector extension.",
        marketlySlug: "cm-mcp-postgres-mcp",
      },
      {
        id: "tool-ma-agent-dev",
        name: "Agent SDK Dev Plugin",
        kind: "plugin",
        roleInAutomation: "Assists with scaffolding and verifying Claude Agent SDK apps inside Claude Code.",
        whyRequired: "Accelerates agent contract validation and test scaffolding.",
        mandatory: false,
        pricingLabel: "Open Source",
        officialUrl: "https://github.com/anthropics/claude-plugins-public/tree/main/plugins/agent-sdk-dev",
        configRequirements: "Install plugin inside Claude Code.",
        marketlySlug: "plugin-agent-sdk-dev",
      },
    ],
    prerequisites: {
      mandatory: [
        { category: "Backend", item: "Python 3.11+ & FastAPI", detail: "Runs LangGraph orchestration and internal service auth." },
        { category: "Database", item: "PostgreSQL with pgvector", detail: "Hosts LangGraph PostgresSaver checkpoints and review queues." },
        { category: "Credentials", item: "ANTHROPIC_API_KEY & INTERNAL_SERVICE_TOKEN", detail: "Secured service-to-service auth." },
        { category: "Auth/RBAC", item: "Moderator Role Check", detail: "Only authorized moderators can resume HITL interrupts." },
      ],
      optional: [
        { category: "Tracing", item: "LangSmith API Key", detail: "Captures per-node latency, token spend, and evaluation runs." },
      ],
      securityRule:
        "Research nodes must run read-only with SSRF guards; publication nodes must only execute after an RBAC-authenticated moderator resumes the LangGraph interrupt() checkpoint.",
    },
    implementationSteps: [
      {
        stepNumber: 1,
        id: "ma-step-1",
        title: "Define Typed Graph State & Node Boundaries",
        whatToDo: "Create a TypedDict/Pydantic state object tracking candidate evidence, classification, retry count, and approval decision.",
        toolToUse: "LangGraph + Pydantic",
        whereToPerform: "services/genai/app/graphs/discovery_graph.py",
        configurationInstructions: [
          "Keep state fields serializable (JSON primitives/lists) so PostgresSaver checkpoints cleanly.",
          "Include an explicit attempts counter to bound retries.",
        ],
        codeSnippet: {
          language: "python",
          label: "Typed StateGraph + HITL Interrupt Pattern",
          code: `from typing import TypedDict, Optional
from langgraph.graph import StateGraph, END
from langgraph.types import interrupt

class DiscoveryState(TypedDict):
    candidate_url: str
    evidence: dict
    classification: Optional[dict]
    decision: Optional[str]
    attempts: int

def human_approval_node(state: DiscoveryState):
    # Suspends execution and persists checkpoint until moderator resumes
    review = interrupt({
        "candidate_url": state["candidate_url"],
        "classification": state["classification"],
    })
    return {"decision": review["decision"]}`,
        },
        expectedResult: "Graph pauses deterministically at human_approval_node with full state persisted.",
        commonMistakes: ["Storing non-JSON-serializable DB connections inside graph state."],
      },
      {
        stepNumber: 2,
        id: "ma-step-2",
        title: "Compile Graph with PostgresSaver & Bounded Recursion",
        whatToDo: "Attach PostgresSaver (or in-memory MemorySaver in unit tests) and enforce recursion_limit=10 on invoke.",
        toolToUse: "LangGraph Checkpointer",
        whereToPerform: "services/genai/app/graphs/discovery_graph.py",
        configurationInstructions: [
          "Configure configurable={'thread_id': thread_id} and recursion_limit=10.",
          "Wrap external fetches in SSRF checks before running research node.",
        ],
        expectedResult: "Agents cannot enter infinite tool loops and survive service restarts.",
        commonMistakes: ["Running StateGraph without recursion_limit or persistent checkpointer."],
      },
      {
        stepNumber: 3,
        id: "ma-step-3",
        title: "Protect Resume Endpoint with RBAC & Internal Token",
        whatToDo: "Gate the Next.js /api/admin/review-queue route with requireRole('moderator','admin') before forwarding resume to FastAPI.",
        toolToUse: "Next.js API + FastAPI",
        whereToPerform: "apps/web/src/app/api/admin/review-queue/route.ts",
        configurationInstructions: [
          "Check authenticated session role on the web tier and verify INTERNAL_SERVICE_TOKEN in FastAPI.",
          "Call Command(resume={'decision': decision}) only on pending checkpoints.",
        ],
        expectedResult: "Unauthenticated or non-moderator users receive 401/403.",
        commonMistakes: ["Letting any logged-in member invoke the graph resume endpoint."],
      },
      {
        stepNumber: 4,
        id: "ma-step-4",
        title: "Verify Pause, Resume & Eval Metrics",
        whatToDo: "Write pytest tests asserting unapproved runs stay paused and rejected decisions never call publish.",
        toolToUse: "Pytest + LangSmith",
        whereToPerform: "services/genai/tests/",
        configurationInstructions: [
          "Assert state.next == ('publish_node',) while paused.",
          "Assert resuming with decision='rejected' exits without DB publication.",
        ],
        expectedResult: "Reproducible verification of multi-agent safety gates.",
        commonMistakes: ["Skipping negative RBAC/rejection tests on HITL resume."],
      },
    ],
    claudeBuildConfig: {
      howClaudeHelps:
        "Claude designs the StateGraph topology, writes Pydantic tool contracts, wires PostgresSaver interrupt/resume endpoints, and builds pytest + LangSmith evaluation harnesses.",
      recommendedModels: "Claude Haiku (classification/extraction nodes) + Claude Sonnet (synthesis & review)",
      expectedInput: "Discovery target URL or multi-step task spec + thread_id.",
      expectedOutput: "Paused review checkpoint awaiting moderator approval; upon resume, published DB & RAG records + trace.",
      securityConsiderations: [
        "Bound recursion_limit and iteration counters.",
        "Separate read-only research tools from write/publish nodes.",
        "Enforce RBAC + internal service token on resume endpoints.",
      ],
      errorHandlingStrategy:
        "Persist node errors on checkpoint metadata; allow clean moderator retry or rejection without corrupting catalog tables.",
      testingRequirements: [
        "Verify interrupt() pauses before publish_node.",
        "Verify rejected resume never mutates published tables.",
        "Verify SSRF guard rejects localhost/metadata URLs.",
      ],
      deploymentRequirements: [
        "Bind FastAPI GenAI service to private internal network with INTERNAL_SERVICE_TOKEN.",
      ],
      promptGuidance:
        "Produce the LangGraph StateGraph, PostgresSaver setup, FastAPI resume endpoint, Next.js RBAC proxy, and pytest suite.",
    },
    expectedResults: {
      finalWorkflowSummary: "SSRF Guard -> Read-Only Research -> Haiku Classification -> interrupt() Queue -> Moderator Resume -> Transactional Publish.",
      expectedOutputArtifact: "Durable, observable multi-agent orchestration service with human governance.",
      benefits: ["Eliminates unreviewed AI publications.", "Survives restarts via PostgreSQL checkpoints."],
      possibleExtensions: ["Expose status via an Agent-to-Agent (A2A) task card endpoint."],
      advancedImprovements: ["Add automated LangSmith dataset evals comparing human edits against agent classifications."],
    },
    troubleshooting: [
      {
        error: "Graph resumes from start instead of paused interrupt()",
        cause: "Caller passed initial state dict instead of Command(resume=...) with matching thread_id.",
        solution: "Invoke graph.ainvoke(Command(resume=payload), config={'configurable': {'thread_id': thread_id}}).",
      },
    ],
    officialDocs: [
      { label: "LangGraph Documentation", url: "https://langchain-ai.github.io/langgraph/", source: "LangChain" },
      { label: "Anthropic Claude Agent SDK (Python)", url: "https://github.com/anthropics/claude-agent-sdk-python", source: "Anthropic" },
    ],
    relatedTutorialSlugs: ["hybrid-rag-with-pgvector-and-langgraph", "mcp-from-first-principles"],
    videoTopics: ["langgraph", "agent-evaluation", "multi-agent-workflows"],
    relatedBlueprintSlugs: ["human-in-the-loop", "data-synchronisation", "scheduled-jobs"],
  },

  // 9. Scheduled Jobs
  {
    slug: "scheduled-jobs",
    sortOrder: 9,
    title: "Scheduled Jobs",
    tagline: "Run idempotent Redis-backed cron jobs for link verification, stale metadata checks, and digests.",
    shortDescription:
      "Prevent overlapping cron executions with Redis distributed locks (SET NX), isolate per-item exceptions so one broken URL never aborts the batch, and emit clean operational health summaries.",
    category: "Background Workers",
    difficulty: "intermediate",
    estimatedSetupMinutes: 35,
    iconKey: "clock",
    whatItDoes: {
      problemSolved:
        "Naive cron scripts break in production when two worker containers trigger the same schedule simultaneously, or when a single unreachable external URL throws an unhandled exception that aborts verification for 1,000 remaining resources.",
      whyNeeded:
        "Deterministic job keys in Redis, bounded HTTP timeouts, per-item exception isolation, and Claude-assisted digest summarization keep scheduled background pipelines restart-safe and observable.",
      realWorldScenarios: [
        "Nightly verification of external Marketly documentation URLs, GitHub repositories, and YouTube video availability.",
        "Weekly scheduled summary comparing newly discovered resources against stale/broken links for moderators.",
        "Periodic token-usage and budget alert checks across FastAPI/Redis telemetry.",
      ],
      whoBenefits: [
        "Platform and DevOps engineers operating recurring ingestion or hygiene pipelines.",
        "Backend developers running multi-replica worker services.",
      ],
      finalResult:
        "An idempotent Python/Node worker schedule locked by Redis deterministic job IDs, verifying external resources safely and persisting structured run summaries to PostgreSQL.",
    },
    workflowSteps: [
      {
        id: "sj-1",
        order: 1,
        title: "Acquire Deterministic Redis Lock",
        nodeType: "trigger",
        summary: "Compute date-window job key and claim exclusive execution via Redis SET NX EX.",
        triggerConditions: "Cron expression (e.g. 0 3 * * * UTC) or manual admin trigger.",
        inputData: "jobName + scheduleWindowKey (e.g. 2026-12-13).",
        processingStep: "SET lock:cron:{jobName}:{window} worker_id NX EX 3600.",
        outputData: "Lock acquired boolean.",
        errorHandling: "If lock exists, skip cleanly so duplicate containers never double-run.",
        modelRecommendation: "Redis SETNX",
        marketlyQuery: "redis",
      },
      {
        id: "sj-2",
        order: 2,
        title: "Load Bounded Batch of Candidates",
        nodeType: "collect",
        summary: "Fetch oldest-verified resources (LIMIT 100) prioritized by stale verification timestamp.",
        inputData: "PostgreSQL tools/videos/sources table.",
        processingStep: "SELECT id, slug, official_url ORDER BY verified_at ASC NULLS FIRST LIMIT 100.",
        outputData: "Bounded batch of 100 resource URLs.",
        errorHandling: "Always cap batch size to respect upstream rate limits and cron window.",
        modelRecommendation: "PostgreSQL Query",
        dependsOn: ["sj-1"],
        marketlyQuery: "postgres",
      },
      {
        id: "sj-3",
        order: 3,
        title: "Verify Links with Per-Item Isolation",
        nodeType: "process",
        summary: "Run SSRF-guarded HEAD/GET checks per resource inside independent try/except blocks.",
        inputData: "Batch of candidate URLs.",
        processingStep: "Validate non-private IP, perform bounded 5s HTTP check with User-Agent, record status.",
        outputData: "Array of { id, status: available|broken|redirected, httpCode }.",
        errorHandling: "A timeout or DNS failure on one item logs broken_links_count++ and continues to the next.",
        modelRecommendation: "Bounded httpx Client",
        dependsOn: ["sj-2"],
        marketlyQuery: "security",
      },
      {
        id: "sj-4",
        order: 4,
        title: "Optional Claude Anomaly Digest",
        nodeType: "ai",
        summary: "When broken links or stale sources appear, summarize actionable patterns for admins.",
        inputData: "Aggregated run counters + sample broken URLs.",
        processingStep: "Only invoke Claude Haiku if broken_count > 0 to save tokens on clean runs.",
        aiOperation: "Group broken URLs by host/cause (404 moved vs 429 rate-limit vs DNS) into moderator brief.",
        outputData: "Concise admin digest.",
        errorHandling: "If Claude API is offline, still persist raw deterministic run metrics.",
        modelRecommendation: "Claude Haiku (Conditional)",
        dependsOn: ["sj-3"],
        marketlyQuery: "sdk",
      },
      {
        id: "sj-5",
        order: 5,
        title: "Persist Run Log & Release Lock",
        nodeType: "notify",
        summary: "Commit discovered/broken counts into discovery logs and update verified_at timestamps.",
        inputData: "Batch results + run summary.",
        processingStep: "Update tool availability statuses and insert source_discovery_logs row.",
        outputData: "Committed run report.",
        errorHandling: "Keep window idempotency lock until TTL or mark completed in DB.",
        modelRecommendation: "PostgreSQL",
        dependsOn: ["sj-4"],
        marketlyQuery: "postgres",
      },
    ],
    requiredTools: [
      {
        id: "tool-sj-redis",
        name: "Redis Distributed Lock & Queue",
        kind: "plugin",
        roleInAutomation: "Ensures single-runner execution across container replicas via atomic SET NX EX.",
        whyRequired: "Prevents duplicate scheduled job runs and concurrent rate-limit storms.",
        mandatory: true,
        pricingLabel: "Open Source",
        officialUrl: "https://redis.io",
        configRequirements: "REDIS_URL environment variable.",
        marketlySlug: "plugin-redis-development",
      },
      {
        id: "tool-sj-postgres",
        name: "PostgreSQL + Discovery Logs",
        kind: "mcp",
        roleInAutomation: "Tracks verified_at timestamps, availability_status, and historical job metrics.",
        whyRequired: "Enables incremental oldest-first verification and admin dashboards.",
        mandatory: true,
        pricingLabel: "Open Source",
        officialUrl: "https://github.com/crystaldba/postgres-mcp",
        configRequirements: "DATABASE_URL + source_discovery_logs table.",
        marketlySlug: "cm-mcp-postgres-mcp",
      },
      {
        id: "tool-sj-python-sdk",
        name: "Anthropic Python SDK",
        kind: "sdk",
        roleInAutomation: "Generates concise moderator digests only when anomalies/broken links are detected.",
        whyRequired: "Turns noisy logs into actionable triage summaries without wasting tokens on healthy runs.",
        mandatory: false,
        pricingLabel: "Open Source",
        officialUrl: "https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/python",
        configRequirements: "ANTHROPIC_API_KEY env var.",
        marketlySlug: "anthropic-doc-cli-sdks-libraries-sdks-python",
      },
    ],
    prerequisites: {
      mandatory: [
        { category: "Cache/Lock", item: "Redis 7+", detail: "Provides atomic SET NX locks across replicas." },
        { category: "Database", item: "PostgreSQL", detail: "Persists verification timestamps and job execution history." },
        { category: "Scheduler", item: "System Cron / Docker Worker / Celery / BullMQ", detail: "Triggers the job on schedule." },
      ],
      optional: [
        { category: "AI Digest", item: "ANTHROPIC_API_KEY", detail: "Optional for summarizing broken-link patterns." },
      ],
      securityRule:
        "Apply SSRF hostname/IP validation before every outbound link check and never follow unbounded redirect chains into internal networks.",
    },
    implementationSteps: [
      {
        stepNumber: 1,
        id: "sj-step-1",
        title: "Acquire Idempotent Window Lock in Redis",
        whatToDo: "Compute a deterministic window key (e.g., YYYY-MM-DD-HH) and claim it via Redis SET NX EX.",
        toolToUse: "Redis Python/Node Client",
        whereToPerform: "services/genai/app/sources/scheduler.py",
        configurationInstructions: [
          "Set an expiration TTL slightly longer than max job runtime (e.g., 3600s) so crashes don't lock forever.",
          "Return early with status='skipped_already_ran' if Redis returns None/False.",
        ],
        codeSnippet: {
          language: "python",
          label: "Deterministic Cron Lock + Per-Item Isolation",
          code: `from datetime import datetime, timezone

def run_link_verification_job(redis_client, db_conn):
    window = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    lock_key = f"cron:verify_links:{window}"
    if redis_client and not redis_client.set(lock_key, "1", nx=True, ex=3600):
        return {"status": "skipped_duplicate_window", "window": window}

    results = {"checked": 0, "broken": 0, "errors": []}
    for row in fetch_oldest_resources(db_conn, limit=100):
        try:
            ok, code = check_url_with_ssrf_guard(row["official_url"])
            results["checked"] += 1
            if not ok:
                results["broken"] += 1
            update_verification_status(db_conn, row["id"], ok, code)
        except Exception as exc:
            results["errors"].append({"id": row["id"], "error": type(exc).__name__})
    return results`,
        },
        expectedResult: "Even if 3 worker replicas fire at 03:00 UTC, exactly 1 executes the batch.",
        commonMistakes: ["Deleting the lock immediately on fast completion (allowing a second skewed container to rerun)."],
      },
      {
        stepNumber: 2,
        id: "sj-step-2",
        title: "Enforce Per-Item Exception Isolation & Rate Limits",
        whatToDo: "Wrap each resource check in its own try/except block and throttle requests per host.",
        toolToUse: "httpx + SSRF Guard",
        whereToPerform: "services/genai/app/sources/scheduler.py",
        configurationInstructions: [
          "Set connect=3s, read=5s timeouts.",
          "Treat HTTP 429 as transient ('rate_limited') rather than marking a healthy resource as permanently broken.",
        ],
        expectedResult: "One failing domain never aborts the rest of the scheduled run.",
        commonMistakes: ["Marking sites returning HTTP 429 or bot challenges as 404 deleted."],
      },
      {
        stepNumber: 3,
        id: "sj-step-3",
        title: "Simulate Single-Source Failure in Unit Tests",
        whatToDo: "Write a test where item #1 raises ConnectionTimeout and verify items #2 and #3 still complete.",
        toolToUse: "Pytest",
        whereToPerform: "services/genai/tests/test_scheduler.py",
        configurationInstructions: [
          "Mock HTTP transport returning Timeout on URL 1 and 200 OK on URL 2.",
          "Assert checked == 2 and Redis duplicate window skips the second invocation.",
        ],
        expectedResult: "Fault isolation verified deterministically offline.",
        commonMistakes: ["Only testing when all URLs return 200 OK."],
      },
    ],
    claudeBuildConfig: {
      howClaudeHelps:
        "Claude implements the Redis SET NX window lock, SSRF-safe bounded HTTP checker, per-item exception isolation loop, and pytest fault-injection tests.",
      recommendedModels: "Claude Haiku (conditional anomaly digest only)",
      expectedInput: "Cron schedule + batch of stale database records.",
      expectedOutput: "Updated resource verification timestamps + discovery run metrics + optional admin summary.",
      securityConsiderations: [
        "Validate resolved IP addresses before every outbound link check (SSRF defense).",
        "Respect host rate limits and distinguish 429 from 404.",
      ],
      errorHandlingStrategy:
        "Isolate exceptions per item; preserve deterministic run summaries even when Claude API is unreachable.",
      testingRequirements: [
        "Verify duplicate lock acquisition in the same window is skipped.",
        "Verify one failing URL does not abort subsequent URLs.",
      ],
      deploymentRequirements: [
        "Configure container healthchecks and non-overlapping cron intervals.",
      ],
      promptGuidance:
        "Implement the Redis window lock, SSRF-safe URL verifier, isolated batch runner, and pytest failure tests.",
    },
    expectedResults: {
      finalWorkflowSummary: "Acquire Redis Window Lock -> Query Stale Batch -> SSRF-Safe Per-Item Checks -> Conditional Haiku Digest -> Persist Run Log.",
      expectedOutputArtifact: "Crash-safe, horizontally scalable scheduled hygiene worker.",
      benefits: ["Zero duplicate cron bursts.", "Single bad host cannot derail batch verification."],
      possibleExtensions: ["Verify YouTube video availability and embed status on the same isolated pattern."],
      advancedImprovements: ["Add per-domain token buckets in Redis to avoid hitting GitHub/npm limits."],
    },
    troubleshooting: [
      {
        error: "Healthy GitHub/docs links falsely flagged broken",
        cause: "Some servers block HTTP HEAD requests with 403/405 even when GET succeeds.",
        solution: "Fall back to a bounded GET request (stream=True, close immediately after headers) whenever HEAD returns 403 or 405.",
      },
    ],
    officialDocs: [
      { label: "Redis Distributed Locks Pattern", url: "https://redis.io/docs/latest/develop/use/patterns/distributed-locks/", source: "Redis" },
      { label: "Anthropic Python SDK Docs", url: "https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/python", source: "Anthropic" },
    ],
    relatedTutorialSlugs: ["context-engineering-and-prompt-caching"],
    videoTopics: ["system-design", "n8n"],
    relatedBlueprintSlugs: ["webhooks", "data-synchronisation", "multi-agent-automation"],
  },

  // 10. Data Synchronisation
  {
    slug: "data-synchronisation",
    sortOrder: 10,
    title: "Data Synchronisation",
    tagline: "Keep Sanity CMS, PostgreSQL metadata, and pgvector RAG chunks synchronized via signed webhooks and hash diffs.",
    shortDescription:
      "Verify Sanity CMS HMAC signatures, compute SHA-256 content hashes over normalized editorial documents, skip unchanged documents with zero embedding cost, and transactionally update PostgreSQL + pgvector.",
    category: "Data & Search Sync",
    difficulty: "advanced",
    estimatedSetupMinutes: 55,
    iconKey: "database",
    whatItDoes: {
      problemSolved:
        "When editorial tutorials or docs live in Sanity CMS while search and RAG live in PostgreSQL + pgvector, manual syncing creates stale AI answers—and naive 're-embed everything on every save' wastes embedding API spend.",
      whyNeeded:
        "Using Sanity signed webhooks + SHA-256 content-hash comparison ensures only genuinely modified documents get chunked and re-embedded, keeping relational metadata and vector indexes atomically aligned.",
      realWorldScenarios: [
        "Updating a tutorial in Sanity CMS and refreshing its PostgreSQL tutorials_metadata row + pgvector chunks within seconds.",
        "Unpublishing or archiving an outdated article in Sanity and immediately removing its RAG chunks so the AI Assistant stops citing it.",
        "Re-running sync idempotently during deployments without paying redundant OpenAI/embedding charges.",
      ],
      whoBenefits: [
        "Full-stack and GenAI engineers running Sanity + PostgreSQL + pgvector architectures.",
        "Editorial teams needing instant search and RAG accuracy after publishing.",
      ],
      finalResult:
        "A signed `/api/webhooks/sanity` sync pipeline that updates relational metadata, skips unchanged content hashes, and refreshes pgvector embeddings inside database transactions.",
    },
    workflowSteps: [
      {
        id: "ds-1",
        order: 1,
        title: "Verify Sanity HMAC Signature",
        nodeType: "trigger",
        summary: "Validate Sanity's t=<ts>,v1=<hmac> signature header over raw body bytes.",
        triggerConditions: "Sanity CMS document publish, update, or delete webhook.",
        inputData: "sanity-webhook-signature header + raw JSON body + SANITY_WEBHOOK_SECRET.",
        processingStep: "Verify timestamp window (<= 5 min) and constant-time HMAC-SHA256 base64url digest.",
        outputData: "Authenticated Sanity document change event.",
        errorHandling: "Return 401 Unauthorized on invalid or expired signatures.",
        modelRecommendation: "Next.js Route Handler",
        marketlyQuery: "sanity",
      },
      {
        id: "ds-2",
        order: 2,
        title: "Normalize Text & Compare SHA-256 Hash",
        nodeType: "branch",
        summary: "Extract clean markdown/text from Portable Text and compare content_hash against PostgreSQL.",
        inputData: "Sanity document slug, title, body Portable Text, updatedAt.",
        processingStep: "Compute SHA-256 hash; query knowledge_documents.content_hash.",
        conditionalBranches: [
          "Hash unchanged -> Skip chunking & embedding (0 API calls)",
          "Hash changed -> Re-chunk and embed new/changed passages",
          "Document deleted/unpublished -> Delete knowledge_documents & cascade chunks",
        ],
        outputData: "Sync action (skip | upsert | delete) + contentHash.",
        errorHandling: "Never leave stale chunks active when a CMS document is unpublished.",
        modelRecommendation: "SHA-256 Diff",
        dependsOn: ["ds-1"],
        marketlyQuery: "sanity",
      },
      {
        id: "ds-3",
        order: 3,
        title: "Chunk & Embed Changed Passages",
        nodeType: "ai",
        summary: "Split normalized text into semantic chunks preserving heading context and provenance URL.",
        inputData: "Updated markdown + canonical slug + source_url.",
        processingStep: "Chunk with overlap and generate embeddings (reusing unchanged chunk hashes if present).",
        aiOperation: "Embed semantic chunks for pgvector cosine retrieval.",
        outputData: "Prepared document_chunks[] with embeddings.",
        errorHandling: "If embedding provider fails, abort before deleting old chunks so search stays live.",
        modelRecommendation: "Embedding Pipeline",
        dependsOn: ["ds-2"],
        marketlyQuery: "rag",
      },
      {
        id: "ds-4",
        order: 4,
        title: "Transactional PostgreSQL + pgvector Upsert",
        nodeType: "action",
        summary: "Update tutorials_metadata, knowledge_documents, and document_chunks inside a single SQL transaction.",
        inputData: "Metadata row + new contentHash + embedded chunks.",
        processingStep: "BEGIN; upsert metadata & document; replace old chunks; COMMIT.",
        outputData: "Atomically updated search + RAG index.",
        errorHandling: "Rollback transaction on any constraint failure; never leave empty chunks.",
        modelRecommendation: "PostgreSQL + pgvector",
        dependsOn: ["ds-3"],
        marketlyQuery: "postgres",
      },
    ],
    requiredTools: [
      {
        id: "tool-ds-sanity",
        name: "Sanity CMS Plugin",
        kind: "plugin",
        roleInAutomation: "Source of truth for editorial documents and GROQ-projected publish webhooks.",
        whyRequired: "Emits signed change events without duplicating rich CMS body authoring in SQL.",
        mandatory: true,
        pricingLabel: "Freemium",
        officialUrl: "https://www.sanity.io",
        configRequirements: "SANITY_PROJECT_ID, SANITY_DATASET, and SANITY_WEBHOOK_SECRET.",
        marketlySlug: "plugin-sanity",
      },
      {
        id: "tool-ds-postgres",
        name: "PostgreSQL + pgvector (Neon / Postgres MCP)",
        kind: "mcp",
        roleInAutomation: "Stores tutorials_metadata, content hashes, tsvector FTS, and vector(1536) HNSW indexes.",
        whyRequired: "Provides transactional consistency between relational metadata and RAG chunks.",
        mandatory: true,
        pricingLabel: "Open Source",
        officialUrl: "https://github.com/crystaldba/postgres-mcp",
        configRequirements: "DATABASE_URL with pgvector extension enabled.",
        marketlySlug: "cm-mcp-postgres-mcp",
      },
      {
        id: "tool-ds-embeddings",
        name: "Anthropic / Embedding Retrieval Guide",
        kind: "api",
        roleInAutomation: "Defines chunk provenance, embedding generation, and hybrid retrieval best practices.",
        whyRequired: "Ensures synchronized chunks carry canonical URLs for grounded citations.",
        mandatory: true,
        pricingLabel: "Free",
        officialUrl: "https://platform.claude.com/docs/en/build-with-claude/embeddings",
        configRequirements: "Configured embedder API key in services/genai.",
        marketlySlug: "anthropic-doc-build-with-claude-embeddings",
      },
    ],
    prerequisites: {
      mandatory: [
        { category: "CMS", item: "Sanity Project & Signed Webhook", detail: "GROQ webhook configured with signing secret." },
        { category: "Database", item: "PostgreSQL + pgvector HNSW Index", detail: "Tables: tutorials_metadata, knowledge_documents, document_chunks." },
        { category: "Backend", item: "Next.js Webhook Route + GenAI Ingest Endpoint", detail: "Verifies Sanity signature and calls FastAPI ingest." },
      ],
      optional: [
        { category: "Cache", item: "Redis Search Cache", detail: "Invalidates cached search entries on document upsert." },
      ],
      securityRule:
        "Verify Sanity's t=<timestamp>,v1=<signature> header against raw bytes with timestamp tolerance before updating any metadata or triggering embeddings.",
    },
    implementationSteps: [
      {
        stepNumber: 1,
        id: "ds-step-1",
        title: "Implement Sanity t=/v1= Webhook Signature Verification",
        whatToDo: "Parse the sanity-webhook-signature header, validate timestamp freshness, and compute HMAC-SHA256 base64url.",
        toolToUse: "Node crypto + Next.js Route",
        whereToPerform: "apps/web/src/lib/sanity-signature.ts",
        configurationInstructions: [
          "Split header on comma to extract t= and v1=.",
          "Sign `${timestamp}.${rawBody}` using SANITY_WEBHOOK_SECRET and compare with timingSafeEqual.",
        ],
        codeSnippet: {
          language: "typescript",
          label: "Sanity Webhook Signature Verifier",
          code: `import { createHmac, timingSafeEqual } from "node:crypto";

export function verifySanitySignature(rawBody: string, header: string | null, secret: string): boolean {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.trim().split("=", 2)));
  const ts = parts.t;
  const sig = parts.v1;
  if (!ts || !sig) return false;
  if (Math.abs(Date.now() - Number(ts)) > 5 * 60 * 1000) return false;

  const expected = createHmac("sha256", secret).update(\`\${ts}.\${rawBody}\`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}`,
        },
        expectedResult: "Stale or spoofed Sanity webhooks reject with 401 before touching DB or embeddings.",
        commonMistakes: ["Using standard hex digest instead of Sanity's base64url digest over `${t}.${rawBody}`."],
      },
      {
        stepNumber: 2,
        id: "ds-step-2",
        title: "Compute SHA-256 Hash to Skip Unchanged Re-Embedding",
        whatToDo: "Normalize title + body text, hash with SHA-256, and compare against stored content_hash.",
        toolToUse: "Python hashlib / Node crypto",
        whereToPerform: "services/genai/app/rag/ingestion.py",
        configurationInstructions: [
          "If stored content_hash == incoming_hash and is_approved unchanged, return skipped=true immediately.",
          "If document was unpublished/deleted, purge its chunks atomically.",
        ],
        expectedResult: "Zero redundant embedding API spend when editorial saves don't change content.",
        commonMistakes: ["Re-embedding all chunks whenever an unrelated timestamp field changes."],
      },
      {
        stepNumber: 3,
        id: "ds-step-3",
        title: "Replace Chunks Transactionally in PostgreSQL",
        whatToDo: "Generate new chunk embeddings first, then delete old chunks and insert new chunks inside one SQL transaction.",
        toolToUse: "PostgreSQL + pgvector",
        whereToPerform: "services/genai/app/rag/ingestion.py",
        configurationInstructions: [
          "Compute embeddings before opening the write transaction so network timeouts never leave empty search results.",
          "Update knowledge_documents.content_hash in the same transaction.",
        ],
        expectedResult: "Search and RAG answers stay continuously consistent during updates.",
        commonMistakes: ["Deleting old chunks before generating new embeddings (leaves a window of missing data if API errors)."],
      },
    ],
    claudeBuildConfig: {
      howClaudeHelps:
        "Claude builds the Sanity HMAC verifier, SHA-256 content-diff pipeline, chunker with heading provenance, and transactional pgvector upsert.",
      recommendedModels: "Deterministic SHA-256 + Embedding model (Claude Sonnet for design & tests)",
      expectedInput: "Signed Sanity GROQ webhook payload.",
      expectedOutput: "Synchronized PostgreSQL metadata + refreshed pgvector chunks (or zero-cost skip on matching hash).",
      securityConsiderations: [
        "Verify Sanity timestamped HMAC signature over raw body.",
        "Only approved/published documents may enter RAG chunks.",
      ],
      errorHandlingStrategy:
        "Generate embeddings before mutating PostgreSQL rows; roll back DB transactions on any chunk write failure.",
      testingRequirements: [
        "Verify unchanged content hash produces 0 embedding API calls.",
        "Verify expired or tampered t=/v1= signature returns 401.",
        "Verify unpublished document removes active RAG chunks.",
      ],
      deploymentRequirements: [
        "Set SANITY_WEBHOOK_SECRET identically in Sanity Manage console and web environment.",
      ],
      promptGuidance:
        "Implement Sanity signature verification, SHA-256 diff check, atomic pgvector upsert, and negative signature tests.",
    },
    expectedResults: {
      finalWorkflowSummary: "Sanity Webhook -> t=/v1= HMAC Verify -> SHA-256 Diff -> Embed Changed Chunks -> Transactional Postgres/pgvector Upsert.",
      expectedOutputArtifact: "Self-updating editorial-to-RAG synchronization pipeline with zero wasted embedding spend.",
      benefits: ["Instant search/RAG freshness after CMS publish.", "Zero stale citations for unpublished docs."],
      possibleExtensions: ["Trigger Redis cache invalidation and Next.js revalidatePath() in the same handler."],
      advancedImprovements: ["Track per-chunk hashes so single-paragraph edits only re-embed the modified chunk."],
    },
    troubleshooting: [
      {
        error: "Sanity webhook verification fails with 401 even with correct secret",
        cause: "Clock skew > 5 min or Sanity projection changed body before signature check.",
        solution: "Read raw request.text() directly and sync container NTP clock.",
      },
    ],
    officialDocs: [
      { label: "Sanity Webhooks Documentation", url: "https://www.sanity.io/docs/webhooks", source: "Sanity" },
      { label: "Anthropic Embeddings Guide", url: "https://platform.claude.com/docs/en/build-with-claude/embeddings", source: "Anthropic" },
    ],
    relatedTutorialSlugs: ["hybrid-rag-with-pgvector-and-langgraph"],
    videoTopics: ["rag-and-memory", "system-design"],
    relatedBlueprintSlugs: ["webhooks", "multi-agent-automation", "scheduled-jobs"],
  },

  // 11. Human-in-the-Loop Automation
  {
    slug: "human-in-the-loop",
    sortOrder: 11,
    title: "Human-in-the-Loop Automation",
    tagline: "Enforce mandatory database-backed approval gates and RBAC audit trails before high-impact actions.",
    shortDescription:
      "Queue AI-proposed mutations in PostgreSQL with full source evidence, pause workflows deterministically until an RBAC-authorized moderator claims and approves the row atomically, and record immutable audit logs.",
    category: "Governance & Safety",
    difficulty: "intermediate",
    estimatedSetupMinutes: 45,
    iconKey: "usercheck",
    whatItDoes: {
      problemSolved:
        "Prompts like 'ask the user before deleting' are soft suggestions—if an AI agent hallucinates or gets prompt-injected, prompt-only guardrails fail to prevent unauthorized publications, database writes, or outbound emails.",
      whyNeeded:
        "True Human-in-the-Loop (HITL) control lives in host database transactions and RBAC middleware: AI proposes candidates into a `pending` queue, and only a moderator-authenticated atomic `UPDATE ... WHERE status = 'pending'` can unlock downstream execution.",
      realWorldScenarios: [
        "Approving newly discovered external tools/MCP servers in an Admin Review Queue before public listing.",
        "Gating bulk customer communications, financial refunds, or production config changes behind two-step approval.",
        "Reviewing AI-drafted blog analyses or community pulse posts with full provenance links.",
      ],
      whoBenefits: [
        "Security, Trust & Safety, and Platform Engineering teams.",
        "Organizations deploying AI into regulated or customer-facing workflows.",
      ],
      finalResult:
        "An atomic review queue + RBAC approval API + immutable audit log ensuring zero high-impact mutations happen without verified human authorization.",
    },
    workflowSteps: [
      {
        id: "hl-1",
        order: 1,
        title: "Propose Candidate with Provenance",
        nodeType: "collect",
        summary: "AI agent stages proposed payload + source URLs as status='pending' in review_queues.",
        triggerConditions: "Upstream agent or automation reaches a high-impact side-effect boundary.",
        inputData: "candidatePayload, sourceUrl, confidenceEvidence, traceId.",
        processingStep: "Insert row into review_queues with status='pending'; block direct write access.",
        outputData: "Pending reviewItemId.",
        errorHandling: "Reject candidates lacking verifiable sourceUrl or structured diff.",
        modelRecommendation: "PostgreSQL Queue",
        marketlyQuery: "agent",
      },
      {
        id: "hl-2",
        order: 2,
        title: "Notify Authorized Reviewers",
        nodeType: "notify",
        summary: "Surface pending item in Moderator Dashboard and/or Slack with evidence preview.",
        inputData: "reviewItemId, summary, provenance links, risk flags.",
        processingStep: "Display side-by-side proposed action, source links, and Approve/Reject controls.",
        outputData: "Reviewer alerted.",
        errorHandling: "Never embed single-click unauthenticated approval URLs in public channels.",
        modelRecommendation: "Admin UI / Slack",
        dependsOn: ["hl-1"],
        marketlyQuery: "slack",
      },
      {
        id: "hl-3",
        order: 3,
        title: "RBAC Gate & Atomic Claim",
        nodeType: "branch",
        summary: "Authenticate reviewer role and atomically transition status from 'pending' inside SQL transaction.",
        inputData: "session.user.id, reviewItemId, decision ('approved'|'rejected'), notes.",
        processingStep: "Verify moderator/admin role; run UPDATE review_queues SET status=$1 WHERE id=$2 AND status='pending' RETURNING *.",
        conditionalBranches: [
          "Row claimed & decision === 'approved' -> Execute downstream mutation",
          "Row claimed & decision === 'rejected' -> Archive candidate and halt",
          "0 rows updated -> Return 409 Conflict (already reviewed by another moderator)",
        ],
        outputData: "Atomically claimed review record.",
        errorHandling: "Non-moderators receive 403 Forbidden; concurrent clicks receive 409 Conflict.",
        modelRecommendation: "RBAC + SQL Transaction",
        dependsOn: ["hl-2"],
        marketlyQuery: "security",
      },
      {
        id: "hl-4",
        order: 4,
        title: "Execute Side Effect & Write Audit Log",
        nodeType: "action",
        summary: "Perform the approved mutation and persist reviewer identity, timestamp, and notes to audit_logs.",
        inputData: "Claimed candidate + reviewerId + decision.",
        processingStep: "Commit approved domain mutation and insert immutable audit_logs entry in same transaction.",
        outputData: "Verified live resource + audit row ID.",
        errorHandling: "If downstream execution fails, roll back or mark execution_failed without silent success.",
        modelRecommendation: "PostgreSQL Transaction",
        dependsOn: ["hl-3"],
        marketlyQuery: "postgres",
      },
    ],
    requiredTools: [
      {
        id: "tool-hl-postgres",
        name: "PostgreSQL (Review Queue & Atomic Locks)",
        kind: "mcp",
        roleInAutomation: "Stores pending queue items and guarantees atomic single-winner approval via WHERE status='pending'.",
        whyRequired: "Prevents race conditions when two moderators click Approve simultaneously.",
        mandatory: true,
        pricingLabel: "Open Source",
        officialUrl: "https://github.com/crystaldba/postgres-mcp",
        configRequirements: "review_queues and audit_logs tables.",
        marketlySlug: "cm-mcp-postgres-mcp",
      },
      {
        id: "tool-hl-langgraph",
        name: "LangGraph HITL Interrupt",
        kind: "framework",
        roleInAutomation: "Suspends multi-step Python agent execution cleanly until moderator resumes the thread.",
        whyRequired: "Avoids holding open HTTP connections or worker processes during human review.",
        mandatory: false,
        pricingLabel: "Open Source",
        officialUrl: "https://github.com/langchain-ai/langchain-mcp-adapters",
        configRequirements: "PostgresSaver checkpointer.",
        marketlySlug: "cm-mcp-langchain-mcp-adapters",
      },
      {
        id: "tool-hl-security",
        name: "Claude Security Plugin",
        kind: "plugin",
        roleInAutomation: "Audits approval routes for broken access control (BOLA/IDOR) and missing RBAC middleware.",
        whyRequired: "Ensures approval endpoints cannot be invoked by standard users or unauthenticated scripts.",
        mandatory: false,
        pricingLabel: "Open Source",
        officialUrl: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/claude-security",
        configRequirements: "Audit /api/admin/* route handlers.",
        marketlySlug: "plugin-claude-security",
      },
      {
        id: "tool-hl-slack",
        name: "Slack Connector",
        kind: "connector",
        roleInAutomation: "Notifies moderators when high-priority items enter pending review.",
        whyRequired: "Reduces approval turnaround latency while keeping execution gated behind authenticated UI.",
        mandatory: false,
        pricingLabel: "Freemium",
        officialUrl: "https://claude.com/marketplace/connectors/slack",
        configRequirements: "Slack Bot Token.",
        marketlySlug: "claude-connectors-slack",
      },
    ],
    prerequisites: {
      mandatory: [
        { category: "Auth/RBAC", item: "Auth.js Session & Role Middleware", detail: "Strict server-side role verification (moderator/admin)." },
        { category: "Database", item: "PostgreSQL Transactions", detail: "Supports atomic UPDATE ... WHERE status = 'pending' RETURNING *." },
        { category: "Audit", item: "Immutable audit_logs Table", detail: "Records actor_id, action, target_id, and timestamp." },
      ],
      optional: [
        { category: "Orchestration", item: "LangGraph PostgresSaver", detail: "If resuming paused multi-step Python agents." },
      ],
      securityRule:
        "Never enforce approval gates solely in system prompts or hide buttons only in frontend UI. Always enforce RBAC and status='pending' atomically inside server SQL transactions.",
    },
    implementationSteps: [
      {
        stepNumber: 1,
        id: "hl-step-1",
        title: "Create Pending-Only Queue Table & Audit Log",
        whatToDo: "Ensure AI workers can only INSERT status='pending' rows and lack direct UPDATE privileges on published tables.",
        toolToUse: "PostgreSQL / Drizzle",
        whereToPerform: "apps/web/src/db/schema.ts",
        configurationInstructions: [
          "Track entity_type, payload jsonb, evidence_summary, status ('pending'|'approved'|'rejected'), reviewed_by_id.",
          "Index on (status, created_at) for fast moderator dashboard loading.",
        ],
        expectedResult: "Clear architectural separation between AI proposals and live published records.",
        commonMistakes: ["Writing candidates directly as published=true and relying on moderators to delete bad rows."],
      },
      {
        stepNumber: 2,
        id: "hl-step-2",
        title: "Enforce RBAC + Atomic SQL Claim on Approval Route",
        whatToDo: "Require moderator/admin role and claim the pending row atomically inside db.transaction().",
        toolToUse: "Next.js API + Drizzle ORM",
        whereToPerform: "apps/web/src/app/api/admin/review-queue/route.ts",
        configurationInstructions: [
          "Return 401 if unauthenticated and 403 if role is not moderator or admin.",
          "Execute UPDATE ... WHERE id = $1 AND status = 'pending' RETURNING * inside transaction.",
          "Return 409 Conflict if 0 rows returned (already claimed).",
        ],
        codeSnippet: {
          language: "typescript",
          label: "RBAC + Atomic Pending Row Claim",
          code: `const session = await auth();
if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
if (!hasRole(session.user.roles, ["moderator", "admin"])) {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

const result = await db.transaction(async (tx) => {
  const [claimed] = await tx
    .update(reviewQueues)
    .set({ status: decision, reviewerId: session.user.id, reviewedAt: new Date() })
    .where(and(eq(reviewQueues.id, itemId), eq(reviewQueues.status, "pending")))
    .returning();

  if (!claimed) return null; // Concurrent moderator already reviewed it

  await tx.insert(auditLogs).values({
    actorId: session.user.id,
    action: \`review_queue.\${decision}\`,
    targetId: claimed.id,
  });
  return claimed;
});

if (!result) return NextResponse.json({ error: "Already reviewed" }, { status: 409 });`,
        },
        expectedResult: "Double-approvals and unauthorized requests are structurally impossible.",
        commonMistakes: ["Checking status === 'pending' in a SELECT then issuing a separate non-atomic UPDATE (TOCTOU race condition)."],
      },
      {
        stepNumber: 3,
        id: "hl-step-3",
        title: "Test Unauthorized & Concurrent Approval Races",
        whatToDo: "Add API security tests verifying member role receives 403 and duplicate approval returns 409.",
        toolToUse: "Vitest",
        whereToPerform: "apps/web/src/app/api/__tests__/security-and-api.test.ts",
        configurationInstructions: [
          "Test unauthenticated POST -> 401.",
          "Test standard member POST -> 403.",
          "Test approving already-approved item -> 409.",
        ],
        expectedResult: "RBAC and concurrency invariants verified automatically.",
        commonMistakes: ["Testing only with an admin session in happy-path E2E tests."],
      },
    ],
    claudeBuildConfig: {
      howClaudeHelps:
        "Claude designs the pending queue schema, writes atomic Drizzle/SQL claim transactions, wires RBAC middleware, and authors 401/403/409 security tests.",
      recommendedModels: "Claude Sonnet (security architecture & transaction design)",
      expectedInput: "AI candidate payload + provenance evidence + authenticated moderator decision.",
      expectedOutput: "Atomically approved/rejected record + committed domain action + immutable audit log.",
      securityConsiderations: [
        "Enforce RBAC on every approval and resume endpoint.",
        "Prevent TOCTOU race conditions via single-statement WHERE status='pending' UPDATEs.",
        "Display raw source provenance clearly so reviewers can verify AI claims before approving.",
      ],
      errorHandlingStrategy:
        "Return 409 Conflict on already-claimed items; roll back transaction if domain mutation fails.",
      testingRequirements: [
        "Assert 401 for anonymous and 403 for standard member callers.",
        "Assert 409 on double-approval attempt.",
      ],
      deploymentRequirements: [
        "Ensure DB backup/retention policy preserves audit_logs.",
      ],
      promptGuidance:
        "Implement the pending queue schema, RBAC-protected atomic claim transaction, moderator UI controls, and 401/403/409 tests.",
    },
    expectedResults: {
      finalWorkflowSummary: "Stage Pending Candidate -> Notify Moderator -> RBAC + Atomic SQL Claim -> Execute Approved Mutation -> Audit Log.",
      expectedOutputArtifact: "Race-free, auditable human approval infrastructure for any AI workflow.",
      benefits: ["Zero unapproved high-impact AI side effects.", "Full compliance and audit history per decision."],
      possibleExtensions: ["Add two-person approval requirement for destructive production operations."],
      advancedImprovements: ["Compute moderator agreement/override rates to measure upstream AI classifier drift."],
    },
    troubleshooting: [
      {
        error: "Two moderators approve the same item and trigger duplicate emails/publishes",
        cause: "Code checked status='pending' with SELECT before updating instead of atomic UPDATE ... WHERE status='pending'.",
        solution: "Replace SELECT + UPDATE with a single atomic UPDATE ... WHERE id=$1 AND status='pending' RETURNING * inside a transaction.",
      },
    ],
    officialDocs: [
      { label: "PostgreSQL Transactions & Concurrency", url: "https://www.postgresql.org/docs/current/tutorial-transactions.html", source: "PostgreSQL" },
      { label: "LangGraph Human-in-the-Loop Docs", url: "https://langchain-ai.github.io/langgraph/", source: "LangChain" },
    ],
    relatedTutorialSlugs: ["n8n-multi-agent-business-automation", "hybrid-rag-with-pgvector-and-langgraph"],
    videoTopics: ["agent-evaluation", "multi-agent-workflows", "langgraph"],
    relatedBlueprintSlugs: ["multi-agent-automation", "n8n-workflows", "business-process-automation"],
  },
];
