import Link from "next/link";
import { BookOpen, Clock } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { listTutorialsMetadata } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function LearnPage({
  searchParams,
}: {
  searchParams: Promise<{ difficulty?: string; type?: string }>;
}) {
  const params = await searchParams;
  const difficulty = params.difficulty ?? "all";
  const contentType = params.type ?? "all";

  const { tutorials } = await listTutorialsMetadata({ difficulty, contentType });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#E5DEC9] pb-8">
        <Badge tone="terracotta">Education Hub</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-[#1A1918]">
          Tutorials, Courses, Learning Paths &amp; Technical Guides
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#5E5A54]">
          Editorial curriculum authored in Sanity CMS and paired with PostgreSQL
          step-by-step progress tracking.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {["all", "beginner", "intermediate", "advanced"].map((lvl) => (
          <Link
            key={lvl}
            href={`/learn?difficulty=${lvl}&type=${contentType}`}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize ${
              difficulty === lvl
                ? "border-[#C2593F] bg-[#C2593F] text-white"
                : "border-[#E5DEC9] bg-[#FFFDF9] text-[#5E5A54]"
            }`}
          >
            {lvl === "all" ? "All Levels" : lvl}
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {tutorials.map((tut) => (
          <Link key={tut.slug} href={`/learn/${tut.slug}`} className="block">
            <Card className="flex h-full flex-col justify-between p-6 transition-colors hover:border-[#C2593F]/60">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="neutral">{tut.contentType.replace("_", " ")}</Badge>
                  <Badge tone="terracotta" className="capitalize">
                    {tut.difficulty}
                  </Badge>
                </div>
                <h2 className="font-editorial mt-4 text-xl font-semibold text-[#1A1918]">
                  {tut.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5E5A54]">
                  {tut.summary}
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-[#EDE7D9] pt-4 text-xs text-[#767067]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {tut.estimatedMinutes} min
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#C2593F]">
                  <BookOpen className="h-3.5 w-3.5" />
                  Start Guide
                </span>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
