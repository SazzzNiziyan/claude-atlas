import Link from "next/link";
import { BookOpen, Clock, ExternalLink, GraduationCap } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function LearnPage({
  searchParams,
}: {
  searchParams: Promise<{ difficulty?: string; type?: string }>;
}) {
  const params = await searchParams;
  const difficulty = params.difficulty ?? "all";
  const contentType = params.type ?? "all";

  const [{ tutorials }, { tools: academyCourses }] = await Promise.all([
    listTutorialsMetadata({ difficulty, contentType }),
    listPublishedTools({ toolType: "course", difficulty }),
  ]);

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

      {/* Official Claude Academy Course Directory */}
      <section className="mt-14 border-t border-[#E5DEC9] pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="verified">
              <GraduationCap className="h-3 w-3" />
              Official Claude Academy ({academyCourses.length})
            </Badge>
            <h2 className="font-editorial mt-3 text-3xl font-semibold text-[#1A1918]">
              Claude Academy Courses &amp; Certificates
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-[#5E5A54]">
              Indexed from academy.claude.com public sitemap metadata with direct links to the official courses and companion video tracks.
            </p>
          </div>
          <Link
            href="/videos/learning-paths"
            className="rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-4 py-2 text-xs font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
          >
            View Structured Video Learning Paths &rarr;
          </Link>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {academyCourses.map((course) => (
            <Card key={course.slug} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="verified">Official Academy</Badge>
                  <Badge tone="neutral" className="capitalize">
                    {course.difficulty}
                  </Badge>
                </div>
                <Link href={`/discover/${course.slug}`} className="group mt-3 block">
                  <h3 className="font-editorial text-lg font-semibold text-[#1A1918] group-hover:text-[#C2593F]">
                    {course.name}
                  </h3>
                </Link>
                <p className="mt-2 text-xs leading-relaxed text-[#5E5A54]">
                  {course.tagline}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[#EDE7D9] pt-3 text-xs">
                <Link
                  href={`/discover/${course.slug}`}
                  className="font-medium text-[#C2593F] hover:underline"
                >
                  Course Summary
                </Link>
                <a
                  href={course.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#1A1918] hover:text-[#C2593F]"
                >
                  Open on Academy
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
