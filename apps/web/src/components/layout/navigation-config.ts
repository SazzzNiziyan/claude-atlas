export interface ContextualNavItem {
  label: string;
  href: string;
  matchPrefixes?: string[];
  exact?: boolean;
}

export interface PrimaryNavDestination {
  id: "discover" | "learn" | "build" | "community";
  label: string;
  href: string;
  matchPrefixes: string[];
  description: string;
  subItems: ContextualNavItem[];
}

export const DISCOVER_SUB_ITEMS: ContextualNavItem[] = [
  { label: "All Resources", href: "/discover", exact: true },
  { label: "MCP Servers", href: "/discover?type=mcp" },
  { label: "Claude Skills", href: "/discover?type=skill" },
  { label: "Plugins", href: "/discover?type=plugin" },
  { label: "Connectors", href: "/discover?type=connector" },
  { label: "Agents", href: "/discover?type=agent" },
  { label: "Claude Products", href: "/products", matchPrefixes: ["/products"] },
  { label: "Compare Tools", href: "/discover/compare", matchPrefixes: ["/discover/compare"] },
];

export const LEARN_SUB_ITEMS: ContextualNavItem[] = [
  { label: "Courses & Academy", href: "/learn", exact: true },
  { label: "Learning Paths", href: "/videos/learning-paths", matchPrefixes: ["/videos/learning-paths"] },
  { label: "YouTube Learning Hub", href: "/videos", exact: true },
  { label: "Video Topics", href: "/videos/topics", matchPrefixes: ["/videos/topics"] },
  { label: "Playlists", href: "/videos/playlists", matchPrefixes: ["/videos/playlists"] },
  { label: "Creators", href: "/videos/creators", matchPrefixes: ["/videos/creators"] },
  { label: "Prompt & Context Mastery", href: "/mastery", matchPrefixes: ["/mastery"] },
  { label: "Official Docs", href: "/discover?type=documentation" },
];

export const BUILD_SUB_ITEMS: ContextualNavItem[] = [
  { label: "Developer Hub", href: "/development", exact: true },
  { label: "Claude Code", href: "/products/claude-code", matchPrefixes: ["/products/claude-code"] },
  { label: "API & Agent SDK", href: "/products/claude-agent-sdk", matchPrefixes: ["/products/claude-agent-sdk"] },
  { label: "Builder Utilities", href: "/build", matchPrefixes: ["/build"] },
  { label: "Automation & Workflows", href: "/automation", matchPrefixes: ["/automation"] },
  { label: "Creative Studio", href: "/creative-studio", matchPrefixes: ["/creative-studio"] },
];

export const COMMUNITY_SUB_ITEMS: ContextualNavItem[] = [
  { label: "Discussions & Contributors", href: "/community", exact: true },
  { label: "Community Marketplace", href: "/marketplace", exact: true },
  { label: "Submit Resource", href: "/marketplace/submit", matchPrefixes: ["/marketplace/submit"] },
];

export const PRIMARY_NAV_ITEMS: PrimaryNavDestination[] = [
  {
    id: "discover",
    label: "Discover",
    href: "/discover",
    matchPrefixes: ["/discover", "/products"],
    description: "Skills, Plugins, MCP servers, Connectors, Agents, SDKs & Claude products",
    subItems: DISCOVER_SUB_ITEMS,
  },
  {
    id: "learn",
    label: "Learn",
    href: "/learn",
    matchPrefixes: ["/learn", "/videos", "/mastery"],
    description: "Courses, tutorials, video learning hub, learning paths & prompt mastery",
    subItems: LEARN_SUB_ITEMS,
  },
  {
    id: "build",
    label: "Build",
    href: "/development",
    matchPrefixes: ["/development", "/build", "/automation", "/creative-studio"],
    description: "Claude Code, APIs, MCP engineering, multi-agent systems & creative workflows",
    subItems: BUILD_SUB_ITEMS,
  },
  {
    id: "community",
    label: "Community",
    href: "/community",
    matchPrefixes: ["/community", "/marketplace"],
    description: "Contributors, technical discussions, moderated listings & submissions",
    subItems: COMMUNITY_SUB_ITEMS,
  },
];

export function isPrimaryDestinationActive(
  pathname: string,
  destination: PrimaryNavDestination,
): boolean {
  return destination.matchPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
