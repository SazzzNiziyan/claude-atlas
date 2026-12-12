import Link from "next/link";
import { Badge, Card } from "@/components/ui/primitives";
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
      <Link href="/videos" className="text-xs font-medium text-[#C2593F] hover:underline">
        &larr; Back to Video Learning Hub
      </Link>
      <div className="mt-4 border-b border-[#E5DEC9] pb-6">
        <Badge tone="terracotta">Topic Taxonomy</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-[#1A1918]">
          Topic-Based Video Collections
        </h1>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {DOMAIN_GROUPS.map((dom) => {
          const domTopics = topics.filter((t) => t.domain === dom.key);
          return (
            <Card key={dom.key} className="p-6">
              <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
                {dom.label}
              </h2>
              {domTopics.length === 0 ? (
                <p className="mt-3 text-xs text-[#5E5A54]">
                  Topics ready for curated video ingestion.
                </p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  {domTopics.map((t) => (
                    <Link
                      key={t.slug}
                      href={`/videos/topics/${t.slug}`}
                      className="rounded-full border border-[#E5DEC9] bg-[#FAF8F4] px-3.5 py-1.5 text-xs font-medium text-[#1A1918] hover:border-[#C2593F] hover:text-[#C2593F]"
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
