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
  { label: "Discover", href: "/marketly", exact: true },
  { label: "Browse All", href: "/discover", exact: true },
  { label: "Categories", href: "/marketly#categories" },
  { label: "Collections", href: "/products", matchPrefixes: ["/products"] },
  { label: "Skills", href: "/marketly/skills", matchPrefixes: ["/marketly/skills"] },
  { label: "MCP Servers", href: "/marketly/mcp", matchPrefixes: ["/marketly/mcp"] },
  { label: "Plugins", href: "/marketly/plugins", matchPrefixes: ["/marketly/plugins"] },
  { label: "Others", href: "/marketly/others", matchPrefixes: ["/marketly/others"] },
  { label: "Compare Tools", href: "/discover/compare", matchPrefixes: ["/discover/compare", "/marketly/compare"] },
];

export const MARKETLY_SUB_ITEMS: ContextualNavItem[] = [
  { label: "Discover", href: "/marketly", exact: true },
  { label: "Browse", href: "/discover", exact: true },
  { label: "Collections", href: "/products", matchPrefixes: ["/products"] },
];

export const LEARN_SUB_ITEMS: ContextualNavItem[] = [
  { label: "Courses & Academy", href: "/learn", exact: true },
  { label: "Learning Paths", href: "/videos/learning-paths", matchPrefixes: ["/videos/learning-paths"] },
  { label: "YouTube Learning Hub", href: "/videos", exact: true },
  { label: "Video Topics", href: "/videos/topics", matchPrefixes: ["/videos/topics"] },
  { label: "Playlists", href: "/videos/playlists", matchPrefixes: ["/videos/playlists"] },
  { label: "Creators", href: "/videos/creators", matchPrefixes: ["/videos/creators"] },
  { label: "Prompt & Context Mastery", href: "/mastery", matchPrefixes: ["/mastery"] },
  { label: "AI News & Blog", href: "/blog", matchPrefixes: ["/blog"] },
  { label: "Official Docs", href: "/discover?type=documentation" },
];

export const BUILD_SUB_ITEMS: ContextualNavItem[] = [
  { label: "Build Hub", href: "/build", exact: true },
  { label: "Claude Code Studio", href: "/build/claude-code", matchPrefixes: ["/build/claude-code"] },
  { label: "Creative Studio", href: "/creative-studio", matchPrefixes: ["/creative-studio"] },
  { label: "Automation Studio", href: "/build/automation", matchPrefixes: ["/build/automation", "/automation"] },
  { label: "Engineering Hub", href: "/development", matchPrefixes: ["/development"] },
  { label: "Builder Utilities", href: "/build/utilities", matchPrefixes: ["/build/utilities"] },
];

export const COMMUNITY_SUB_ITEMS: ContextualNavItem[] = [
  { label: "Discussions & Contributors", href: "/community", exact: true },
  { label: "AI Community Pulse", href: "/community/pulse", matchPrefixes: ["/community/pulse"] },
  { label: "Community Marketplace", href: "/marketplace", exact: true },
  { label: "Submit Resource", href: "/marketplace/submit", matchPrefixes: ["/marketplace/submit"] },
];

export const PRIMARY_NAV_ITEMS: PrimaryNavDestination[] = [
  {
    id: "discover",
    label: "Marketly",
    href: "/marketly",
    matchPrefixes: ["/discover", "/marketly", "/products"],
    description: "Skills, Plugins, MCP servers, Connectors, Agents, SDKs & Claude products",
    subItems: DISCOVER_SUB_ITEMS,
  },
  {
    id: "learn",
    label: "Learn",
    href: "/learn",
    matchPrefixes: ["/learn", "/videos", "/mastery", "/blog"],
    description: "Topic search, course recommendations, Academy paths, YouTube Hub & Mastery",
    subItems: LEARN_SUB_ITEMS,
  },
  {
    id: "build",
    label: "Build",
    href: "/build",
    matchPrefixes: ["/build", "/development", "/automation", "/creative-studio"],
    description: "Claude Code Studio, Creative Studio, AI Agents, MCP & Automation workflows",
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
