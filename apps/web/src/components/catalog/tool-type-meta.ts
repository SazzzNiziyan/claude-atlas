import {
  BookOpen,
  Bot,
  Code2,
  FileCode2,
  GitBranch,
  GraduationCap,
  Layers,
  Puzzle,
  Server,
  Sparkles,
  Webhook,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import type { ToolType } from "@/lib/catalog";

export interface ToolTypeMeta {
  value: ToolType;
  label: string;
  pluralLabel: string;
  Icon: LucideIcon;
  description: string;
}

export const TOOL_TYPE_META: Record<ToolType, ToolTypeMeta> = {
  mcp: {
    value: "mcp",
    label: "MCP Server",
    pluralLabel: "MCP Servers",
    Icon: Server,
    description: "Model Context Protocol servers extending Claude tools & data access",
  },
  skill: {
    value: "skill",
    label: "Skill",
    pluralLabel: "Claude Skills",
    Icon: Sparkles,
    description: "Progressive-disclosure SKILL.md instruction packages",
  },
  plugin: {
    value: "plugin",
    label: "Plugin",
    pluralLabel: "Plugins",
    Icon: Puzzle,
    description: "Official & community Claude Code / Cowork plugin bundles",
  },
  connector: {
    value: "connector",
    label: "Connector",
    pluralLabel: "Connectors",
    Icon: Webhook,
    description: "Pre-built integrations for workspace & SaaS data sources",
  },
  agent: {
    value: "agent",
    label: "Agent",
    pluralLabel: "Agents",
    Icon: Bot,
    description: "Specialized autonomous & multi-agent workflows",
  },
  workflow: {
    value: "workflow",
    label: "Workflow",
    pluralLabel: "Workflows",
    Icon: Workflow,
    description: "n8n, webhook, and production automation pipelines",
  },
  sdk: {
    value: "sdk",
    label: "SDK",
    pluralLabel: "SDKs & APIs",
    Icon: Code2,
    description: "Official Python, TypeScript, and Agent SDK packages",
  },
  repository: {
    value: "repository",
    label: "Repository",
    pluralLabel: "Repositories",
    Icon: GitBranch,
    description: "Open-source GitHub reference repos and toolkits",
  },
  course: {
    value: "course",
    label: "Course",
    pluralLabel: "Courses",
    Icon: GraduationCap,
    description: "Claude Academy and structured learning programs",
  },
  documentation: {
    value: "documentation",
    label: "Docs",
    pluralLabel: "Documentation",
    Icon: BookOpen,
    description: "Official Anthropic reference guides & Cookbooks",
  },
  template: {
    value: "template",
    label: "Template",
    pluralLabel: "Templates",
    Icon: FileCode2,
    description: "Starter configurations, prompts, and boilerplate patterns",
  },
  framework: {
    value: "framework",
    label: "Framework",
    pluralLabel: "Frameworks",
    Icon: Layers,
    description: "Orchestration, RAG, and evaluation frameworks",
  },
};

export const ORDERED_TOOL_TYPES: ToolTypeMeta[] = [
  TOOL_TYPE_META.mcp,
  TOOL_TYPE_META.skill,
  TOOL_TYPE_META.plugin,
  TOOL_TYPE_META.connector,
  TOOL_TYPE_META.agent,
  TOOL_TYPE_META.workflow,
  TOOL_TYPE_META.sdk,
  TOOL_TYPE_META.repository,
  TOOL_TYPE_META.course,
  TOOL_TYPE_META.documentation,
  TOOL_TYPE_META.template,
  TOOL_TYPE_META.framework,
];
