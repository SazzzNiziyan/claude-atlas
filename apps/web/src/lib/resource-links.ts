export interface ResourceLinkInput {
  toolType: string;
  websiteUrl?: string | null;
  officialUrl: string;
  repoUrl?: string | null;
  docsUrl?: string | null;
}

export interface ResolvedResourceLinks {
  projectWebsite: string | null;
  sourceRepository: string | null;
  documentation: string | null;
  officialResource: string | null;
}

const REPO_HOSTS = new Set([
  "github.com",
  "www.github.com",
  "gitlab.com",
  "www.gitlab.com",
  "bitbucket.org",
  "www.bitbucket.org",
  "codeberg.org",
]);

export function normalizeUrlForComparison(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("https://")) return null;
  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase();
    const path = u.pathname.replace(/\/+$/, "") || "";
    const hash = u.hash || "";
    return `${u.protocol}//${host}${path}${u.search}${hash}`;
  } catch {
    return null;
  }
}

export function isRepositoryHostUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return REPO_HOSTS.has(host);
  } catch {
    return false;
  }
}

/**
 * Resolve independent, non-duplicated external resource links in strict priority:
 * 1. Project Website (only when explicitly verified in websiteUrl and not a repo URL)
 * 2. Source Repository (repoUrl)
 * 3. Documentation (docsUrl, distinct from website & repo)
 * 4. Official Resource (officialUrl, only when distinct from all above)
 */
export function resolveResourceLinks(input: ResourceLinkInput): ResolvedResourceLinks {
  const seen = new Set<string>();

  const rawRepo = input.repoUrl?.trim() || null;
  const normRepo = normalizeUrlForComparison(rawRepo);

  const rawWebsite = input.websiteUrl?.trim() || null;
  const normWebsite = normalizeUrlForComparison(rawWebsite);

  let projectWebsite: string | null = null;
  if (
    rawWebsite &&
    normWebsite &&
    !isRepositoryHostUrl(rawWebsite) &&
    normWebsite !== normRepo
  ) {
    projectWebsite = rawWebsite;
    seen.add(normWebsite);
  }

  let sourceRepository: string | null = null;
  if (rawRepo && normRepo && !seen.has(normRepo)) {
    sourceRepository = rawRepo;
    seen.add(normRepo);
  }

  const rawDocs = input.docsUrl?.trim() || null;
  const normDocs = normalizeUrlForComparison(rawDocs);
  let documentation: string | null = null;
  if (rawDocs && normDocs && !seen.has(normDocs)) {
    documentation = rawDocs;
    seen.add(normDocs);
  }

  const rawOfficial = input.officialUrl?.trim() || null;
  const normOfficial = normalizeUrlForComparison(rawOfficial);
  let officialResource: string | null = null;
  if (rawOfficial && normOfficial && !seen.has(normOfficial)) {
    officialResource = rawOfficial;
    seen.add(normOfficial);
  }

  return {
    projectWebsite,
    sourceRepository,
    documentation,
    officialResource,
  };
}

export function getOriginBadgeLabel(
  isOfficial: boolean,
  originKind?: string | null,
): string {
  if (isOfficial) {
    if (originKind === "third_party") return "Official Partner";
    return "Official Anthropic";
  }
  if (originKind === "open_source") return "Open Source";
  if (originKind === "educational") return "Educational";
  return "Community";
}
