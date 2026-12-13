import Link from "next/link";
import { ListVideo, Search } from "lucide-react";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { Card } from "@/components/ui/primitives";
import { listVideoTopics } from "@/lib/videos";

export const dynamic = "force-dynamic";

const DOMAIN_GROUPS = [
  { key: "claude_ecosystem", label: "Claude Ecosystem" },
  { key: "ai_development", label: "AI Development" },
  { key: "automation", label: "Automation" },
  { key: "creative_applications", label: "Creative Applications" },
  { key: "software_engineering", label: "Software Engineering" },
];

export default async function VideoTopicsPage() {
  const topics = await listVideoTopics();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Learn", href: "/learn" },
          { label: "YouTube Learning Hub", href: "/videos" },
          { label: "Video Topics" },
        ]}
        backLink={{ label: "Back to YouTube Learning Hub", href: "/videos" }}
        badge="Topic Taxonomy"
        title="Topic-Based Video Collections"
        description="Browse curated engineering videos organized across the Claude ecosystem, AI development, automation workflows, creative studio, and software engineering."
        actions={
          <>
            <Link
              href="/videos/search"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-hover"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Search Video Catalog
            </Link>
            <Link
              href="/videos/playlists"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink hover:bg-muted"
            >
              <ListVideo className="h-4 w-4 text-accent-text" aria-hidden="true" />
              Explore Playlists
            </Link>
          </>
        }
        sectionNav="learn"
      />

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {DOMAIN_GROUPS.map((dom) => {
          const domTopics = topics.filter((t) => t.domain === dom.key);
          return (
            <Card key={dom.key} className="p-6">
              <h2 className="font-editorial text-2xl font-semibold text-ink">
                {dom.label}
              </h2>
              {domTopics.length === 0 ? (
                <p className="mt-3 text-xs text-ink-muted">
                  Topics ready for curated video ingestion.
                </p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  {domTopics.map((t) => (
                    <Link
                      key={t.slug}
                      href={`/videos/topics/${t.slug}`}
                      className="rounded-full border border-edge bg-elevated px-3.5 py-1.5 text-xs font-medium text-ink hover:border-accent-brand hover:text-accent-text"
                    >
                      {t.name}
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
