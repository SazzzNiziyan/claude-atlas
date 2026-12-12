import { createClient } from "@sanity/client";

export interface SanityEditorialDocument {
  _id: string;
  _type: string;
  _rev?: string;
  title: string;
  slug: string;
  summary: string;
  module: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedMinutes: number;
  prerequisites?: string[];
  steps?: Array<{
    stepKey: string;
    heading: string;
    instructions?: string;
    codeSnippet?: string;
  }>;
  body?: unknown[];
  creativeDiscipline?: string;
  toolchain?: string[];
  author?: {
    name: string;
    role?: string;
  };
  publishedAt?: string;
}

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production";
const apiVersion = process.env.SANITY_API_VERSION ?? "2025-05-01";
const token = process.env.SANITY_API_READ_TOKEN;

export function isSanityConfigured(): boolean {
  return Boolean(projectId && projectId !== "demo-project" && projectId.trim().length > 0);
}

export const sanityClient = isSanityConfigured()
  ? createClient({
      projectId: projectId!,
      dataset,
      apiVersion,
      useCdn: !token,
      token,
    })
  : null;

const EDITORIAL_BY_SLUG_GROQ = `*[
  _type in ["tutorial", "article", "course", "learningPath", "guide", "creativeWorkflow"]
  && slug.current == $slug
][0]{
  _id,
  _type,
  _rev,
  title,
  "slug": slug.current,
  summary,
  module,
  difficulty,
  estimatedMinutes,
  prerequisites,
  steps,
  body,
  creativeDiscipline,
  toolchain,
  "author": author->{name, role},
  publishedAt
}`;

const EDITORIAL_LIST_GROQ = `*[
  _type in ["tutorial", "article", "course", "learningPath", "guide", "creativeWorkflow"]
  && ($module == "" || module == $module)
] | order(publishedAt desc) {
  _id,
  _type,
  title,
  "slug": slug.current,
  summary,
  module,
  difficulty,
  estimatedMinutes,
  creativeDiscipline,
  toolchain,
  publishedAt
}`;

export async function fetchSanityDocumentBySlug(
  slug: string,
): Promise<SanityEditorialDocument | null> {
  if (!sanityClient) {
    return null;
  }
  return sanityClient.fetch<SanityEditorialDocument | null>(
    EDITORIAL_BY_SLUG_GROQ,
    { slug },
  );
}

export async function fetchSanityDocuments(
  moduleFilter = "",
): Promise<SanityEditorialDocument[]> {
  if (!sanityClient) {
    return [];
  }
  return sanityClient.fetch<SanityEditorialDocument[]>(EDITORIAL_LIST_GROQ, {
    module: moduleFilter,
  });
}
