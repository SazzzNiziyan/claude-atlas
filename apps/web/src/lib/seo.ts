import type { Metadata } from "next";

export const PRODUCTION_SITE_URL = "https://claude-atlas-web.onrender.com";
export const OG_IMAGE_PATH = "/og-image.png";
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_ALT = "Claude Atlas — Discover. Learn. Build. Automate.";

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.SITE_URL ??
    PRODUCTION_SITE_URL;
  const normalized = raw.replace(/\/+$/, "");
  if (
    process.env.NODE_ENV === "production" &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)
  ) {
    return PRODUCTION_SITE_URL;
  }
  return normalized;
}

export function buildCanonicalUrl(path: string): string {
  const base = getSiteUrl();
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalized}`;
}

export function getDefaultOgImage(alt = OG_IMAGE_ALT) {
  return {
    url: buildCanonicalUrl(OG_IMAGE_PATH),
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    alt,
  };
}

export function buildMetadata(options: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  noIndex?: boolean;
  imageAlt?: string;
}): Metadata {
  const canonical = buildCanonicalUrl(options.path);
  const ogImage = getDefaultOgImage(options.imageAlt ?? options.title);
  return {
    title: options.title,
    description: options.description,
    alternates: {
      canonical,
    },
    robots: options.noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title: options.title,
      description: options.description,
      url: canonical,
      siteName: "Claude Atlas",
      type: options.type ?? "website",
      images: [ogImage],
      ...(options.publishedTime ? { publishedTime: options.publishedTime } : {}),
      ...(options.modifiedTime ? { modifiedTime: options.modifiedTime } : {}),
      ...(options.authors ? { authors: options.authors } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: options.title,
      description: options.description,
      images: [{ url: ogImage.url, alt: ogImage.alt }],
    },
  };
}

export function buildOrganizationJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Claude Atlas",
    url: siteUrl,
    logo: buildCanonicalUrl("/images/claude-atlas-mark.png"),
    description:
      "Independent educational ecosystem, verified AI tool & MCP marketplace, and GenAI engineering platform. Not an official Anthropic product.",
  };
}

export function buildWebSiteJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Claude Atlas",
    url: siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/discover?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; path?: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      ...(item.path ? { item: buildCanonicalUrl(item.path) } : {}),
    })),
  };
}

export function buildArticleJsonLd(options: {
  title: string;
  description: string;
  path: string;
  authorName: string;
  publishedAt: string;
  updatedAt?: string;
  isTechArticle?: boolean;
}) {
  return {
    "@context": "https://schema.org",
    "@type": options.isTechArticle ? "TechArticle" : "Article",
    headline: options.title,
    description: options.description,
    url: buildCanonicalUrl(options.path),
    datePublished: options.publishedAt,
    ...(options.updatedAt ? { dateModified: options.updatedAt } : {}),
    author: {
      "@type": "Person",
      name: options.authorName,
    },
    publisher: {
      "@type": "Organization",
      name: "Claude Atlas",
      url: getSiteUrl(),
    },
  };
}

export function buildVideoObjectJsonLd(options: {
  title: string;
  description: string;
  path: string;
  thumbnailUrl: string;
  publishedAt: string | null;
  channelName: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: options.title,
    description: options.description,
    url: buildCanonicalUrl(options.path),
    thumbnailUrl: options.thumbnailUrl,
    ...(options.publishedAt ? { uploadDate: options.publishedAt } : {}),
    author: {
      "@type": "Person",
      name: options.channelName,
    },
  };
}

export function buildCourseJsonLd(options: {
  title: string;
  description: string;
  path: string;
  providerName?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: options.title,
    description: options.description,
    url: buildCanonicalUrl(options.path),
    provider: {
      "@type": "Organization",
      name: options.providerName ?? "Claude Atlas",
    },
  };
}

/**
 * Serialize JSON-LD for an inline <script type="application/ld+json">.
 *
 * JSON.stringify does not escape "<", so a value such as `</script><script>...`
 * in a third-party resource name would close the script element and inject HTML
 * (stored XSS). Escaping <, >, & and the JS line separators keeps the payload
 * valid JSON while making it inert inside HTML.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
