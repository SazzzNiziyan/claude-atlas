import Link from "next/link";
import { ArrowRight, BookOpen, GraduationCap, Wrench } from "lucide-react";
import { ToolCard } from "@/components/catalog/ToolCard";
import { Badge, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import type { CatalogTool, CatalogTutorial } from "@/lib/catalog";
import type { CatalogVideo, CatalogVideoLearningPath } from "@/lib/videos";

export function RelatedContentSection({
  title = "Recommended Resources, Tutorials & Videos",
  videos = [],
  tutorials = [],
  learningPaths = [],
  tools = [],
  isAuthenticated = false,
}: {
  title?: string;
  videos?: CatalogVideo[];
  tutorials?: CatalogTutorial[];
  learningPaths?: CatalogVideoLearningPath[];
  tools?: CatalogTool[];
  isAuthenticated?: boolean;
}) {
  const hasAny =
    videos.length > 0 ||
    tutorials.length > 0 ||
    learningPaths.length > 0 ||
    tools.length > 0;

  if (!hasAny) return null;

  return (
    <section className="space-y-10" aria-label={title}>
      {tutorials.length > 0 && (
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-editorial flex items-center gap-2 text-2xl font-semibold text-ink">
              <BookOpen className="h-5 w-5 text-accent-text" aria-hidden="true" />
              Written Tutorials &amp; Guides
            </h2>
            <Link href="/learn" className="text-xs font-semibold text-accent-text hover:underline">
              All tutorials →
            </Link>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {tutorials.map((tut) => (
              <Link key={tut.slug} href={`/learn/${tut.slug}`} className="block h-full">
                <Card variant="interactive" className="flex h-full flex-col justify-between p-5">
                  <div>
                    <Badge tone="neutral">{tut.difficulty}</Badge>
                    <h3 className="font-editorial mt-2.5 text-lg font-semibold text-ink">
                      {tut.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs text-ink-muted">{tut.summary}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent-text">
                    Read tutorial <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {learningPaths.length > 0 && (
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-editorial flex items-center gap-2 text-2xl font-semibold text-ink">
              <GraduationCap className="h-5 w-5 text-accent-text" aria-hidden="true" />
              Recommended Learning Paths
            </h2>
            <Link
              href="/videos/learning-paths"
              className="text-xs font-semibold text-accent-text hover:underline"
            >
              Explore paths →
            </Link>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {learningPaths.map((path) => (
              <Link
                key={path.slug}
                href={`/videos/learning-paths#${path.slug}`}
                className="block h-full"
              >
                <Card variant="interactive" className="flex h-full flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="terracotta">{path.difficulty}</Badge>
                      <span className="text-[11px] text-ink-subtle">
                        {path.steps.length} steps · {path.estimatedMinutes} min
                      </span>
                    </div>
                    <h3 className="font-editorial mt-2.5 text-lg font-semibold text-ink">
                      {path.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs text-ink-muted">{path.summary}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent-text">
                    Start learning path <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {tools.length > 0 && (
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-editorial flex items-center gap-2 text-2xl font-semibold text-ink">
              <Wrench className="h-5 w-5 text-accent-text" aria-hidden="true" />
              Related Tools, Skills &amp; MCP Servers
            </h2>
            <Link href="/discover" className="text-xs font-semibold text-accent-text hover:underline">
              Browse Marketly →
            </Link>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </div>
      )}

      {videos.length > 0 && (
        <RelatedVideosSection
          title="Recommended YouTube Tutorials"
          videos={videos}
          isAuthenticated={isAuthenticated}
        />
      )}
    </section>
  );
}
