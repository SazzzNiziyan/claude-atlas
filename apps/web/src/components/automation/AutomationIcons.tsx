import {
  Bot,
  Clock,
  Database,
  FileText,
  Globe,
  Mail,
  RefreshCw,
  UserCheck,
  Webhook,
  Workflow,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { AutomationIconKey, WorkflowNodeKind } from "@/lib/automation-blueprints-types";

export const AUTOMATION_ICON_MAP: Record<AutomationIconKey, LucideIcon> = {
  workflow: Workflow,
  zap: Zap,
  webhook: Webhook,
  globe: Globe,
  mail: Mail,
  filetext: FileText,
  refresh: RefreshCw,
  bot: Bot,
  clock: Clock,
  database: Database,
  usercheck: UserCheck,
};

export const NODE_KIND_META: Record<
  WorkflowNodeKind,
  { label: string; badgeTone: "neutral" | "terracotta" | "verified" | "warning" }
> = {
  trigger: { label: "Trigger", badgeTone: "terracotta" },
  collect: { label: "Data Collection", badgeTone: "neutral" },
  process: { label: "Processing", badgeTone: "neutral" },
  ai: { label: "AI Analysis", badgeTone: "terracotta" },
  branch: { label: "Decision / Gate", badgeTone: "warning" },
  action: { label: "Action", badgeTone: "verified" },
  notify: { label: "Output & Log", badgeTone: "verified" },
  error_handler: { label: "Error Handling", badgeTone: "warning" },
};
