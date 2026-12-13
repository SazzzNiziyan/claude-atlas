import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, ExternalLink, GraduationCap } from "lucide-react";
import { auth } from "@/auth";
import { ToolCard } from "@/components/catalog/ToolCard";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { listPublishedToolsIncluding } from "@/lib/catalog";
import { CLAUDE_PRODUCTS, getClaudeProductBySlug } from "@/lib/products";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getClaudeProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const [session, { tools: allTools }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listPublishedToolsIncluding(product.academyCourseSlug ? [product.academyCourseSlug] : [], { sort: "popular" }),
    getRelatedVideosForTopic(product.videoKeywords, { limit: 3 }),
  ]);

  const matchingTools = allTools
    .filter((t) => {
      const hay = `${t.slug} ${t.name} ${t.tagline} ${t.tags.join(" ")}`.toLowerCase();
      return product.toolKeywords.some((kw) => hay.includes(kw.toLowerCase()));
    })
    .slice(0, 6);

  const academyCourse = product.academyCourseSlug
    ? allTools.find((t) => t.slug === product.academyCourseSlug) ?? null
    : null;

  const siblingProducts = CLAUDE_PRODUCTS.filter(
    (p) => p.group === product.group && p.slug !== product.slug,
  ).slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 [&>nav]:mb-0">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Marketly", href: "/marketly" },
            { label: "Collections", href: "/products" },
            { label: product.name },
          ]}
        />
        <Link
          href="/products"
          aria-label="Back to Collections"
          className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-edge-strong hover:bg-surface-hover hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
          Back to Collections
        </Link>
      </div>

      <div className="mt-4 border-b border-edge pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="terracotta">{product.group}</Badge>
          <Badge tone="neutral">{product.availabilityNote}</Badge>
        </div>

        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink sm:text-5xl">
          {product.name}
        </h1>
        <p className="mt-3 max-w-3xl text-lg leading-relaxed text-ink-muted">
          {product.tagline}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={product.officialUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-on-accent hover:bg-accent-hover"
          >
            Official {product.name} Resource
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a
            href={product.docsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-edge-strong bg-surface px-4 text-xs font-medium text-ink hover:bg-elevated"
          >
            Official Documentation
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <Link
            href="/build"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-edge-strong bg-surface px-4 text-xs font-medium text-ink hover:bg-elevated"
          >
            Open Interactive Config Builders
          </Link>
        </div>
      </div>

      {/* Product Architecture Overview */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card className="space-y-5 p-6 lg:col-span-2">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-ink">What It Is</h2>
            <p className="mt-2 text-sm leading-7 text-ink-muted">{product.whatItIs}</p>
          </div>
          <div>
            <h3 className="font-editorial text-xl font-semibold text-ink">
              What Problem It Solves
            </h3>
            <p className="mt-2 text-sm leading-7 text-ink-muted">{product.problemSolved}</p>
          </div>
          <div>
            <h3 className="font-editorial text-xl font-semibold text-ink">Who Should Use It</h3>
            <p className="mt-2 text-sm leading-7 text-ink-muted">{product.whoShouldUse}</p>
          </div>
          <div>
            <h3 className="font-editorial text-xl font-semibold text-ink">How It Works</h3>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-ink-muted">
              {product.howItWorks.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="font-editorial text-lg font-semibold text-ink">
              Key Capabilities
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-ink-muted">
              {product.importantFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verified" aria-hidden="true" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <h3 className="font-editorial text-lg font-semibold text-ink">
              Practical Use Cases
            </h3>
            <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs text-ink-muted">
              {product.practicalUseCases.map((uc) => (
                <li key={uc}>{uc}</li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <h3 className="font-editorial text-lg font-semibold text-ink">Getting Started</h3>
            <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-xs text-ink-muted">
              {product.gettingStartedSteps.map((st) => (
                <li key={st}>{st}</li>
              ))}
            </ol>
          </Card>

          {academyCourse && (
            <Card className="border-accent-border bg-accent-soft p-5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-accent-text">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                Official Companion Course
              </div>
              <h3 className="font-editorial mt-2 text-base font-semibold text-ink">
                {academyCourse.name}
              </h3>
              <p className="mt-1 text-xs text-ink-muted">{academyCourse.tagline}</p>
              <Link
                href={`/discover/${academyCourse.slug}`}
                className="mt-3 inline-block text-xs font-semibold text-accent-text underline"
              >
                Inspect Course Details &rarr;
              </Link>
            </Card>
          )}
        </div>
      </div>

      {/* Matching Verified Tools & Documentation */}
      {matchingTools.length > 0 && (
        <section className="mt-12">
          <div className="flex items-end justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              Related Tools, Plugins &amp; Official Documentation ({matchingTools.length})
            </h2>
            <Link
              href={`/discover?q=${encodeURIComponent(product.toolKeywords[0] ?? product.name)}`}
              className="text-xs font-medium text-accent-text hover:underline"
            >
              Search all matching resources &rarr;
            </Link>
          </div>
          <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {matchingTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>
      )}

      {/* Related Videos */}
      <div className="mt-12">
        <RelatedVideosSection
          title={`Videos Explaining ${product.name}`}
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>

      {/* Sibling Products */}
      {siblingProducts.length > 0 && (
        <section className="mt-12 border-t border-edge pt-8">
          <h2 className="font-editorial text-xl font-semibold text-ink">
            More in {product.group}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {siblingProducts.map((sib) => (
              <Link key={sib.slug} href={`/products/${sib.slug}`}>
                <Card variant="interactive" className="h-full p-4">
                  <p className="font-editorial text-base font-semibold text-ink">{sib.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{sib.tagline}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
