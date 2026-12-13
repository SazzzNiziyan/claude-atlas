import Link from "next/link";
import { ArrowRight, BookOpen, Wrench } from "lucide-react";
import { auth } from "@/auth";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { TokenCostCalculator } from "@/components/mastery/TokenCostCalculator";
import { Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { listTutorialsMetadata } from "@/lib/catalog";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

const MASTERY_TOPICS = [
  {
    title: "Prompt & Context Engineering",
    href: "/learn/context-engineering-and-prompt-caching",
    body: "Structure XML/Markdown boundaries, place deterministic instructions and reference docs in static prefixes, and prevent context rot.",
  },
  {
    title: "Prompt Caching & Token Optimization",
    href: "/build",
    body: "Keep static prefixes >= 1,024 tokens with ephemeral cache breakpoints, deduplicate overlapping RAG chunks, and cap output tokens.",
  },
  {
    title: "Model Selection & Temperature",
    href: "/products/claude-platform",
    body: "Route high-volume classification/verification to Haiku; reserve Sonnet for synthesis and architecture. Keep temperature <= 0.2 for grounded RAG.",
  },
  {
    title: "Security, Permissions & Guardrails",
    href: "/products/hooks",
    body: "Enforce SSRF allowlists, RBAC tool permissions, secret redaction, and mandatory human approval in application code — never via prompts alone.",
  },
];

export default async function MasteryPage() {
  const [session, { tutorials }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listTutorialsMetadata({ module: "mastery" }),
    getRelatedVideosForTopic(["context", "thinks", "eval", "subagents"], { limit: 3 }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Learn", href: "/learn" },
          { label: "Prompt & Context Mastery" },
        ]}
        backLink={{ label: "Back to Learn", href: "/learn" }}
        badge="Mastery & Cost Engineering"
        title="Prompt Engineering, Context Hygiene, Caching & Security"
        description="Optimize latency, token budgets, model routing, and deterministic safety boundaries across production Claude systems."
        actions={
          <>
            <Link
              href="/build"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-hover"
            >
              <Wrench className="h-4 w-4" aria-hidden="true" />
              Open API &amp; SKILL.md Builder
            </Link>
            <Link
              href="/learn/context-engineering-and-prompt-caching"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink hover:bg-muted"
            >
              <BookOpen className="h-4 w-4 text-accent-text" aria-hidden="true" />
              Context Caching Guide
            </Link>
          </>
        }
        sectionNav="learn"
      />

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {MASTERY_TOPICS.map((item) => (
          <Link key={item.title} href={item.href} className="block h-full">
            <Card variant="interactive" className="flex h-full flex-col justify-between p-6">
              <div>
                <h2 className="font-editorial text-xl font-semibold text-ink">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.body}</p>
              </div>
              <div className="mt-4 flex items-center gap-1 text-xs font-medium text-accent-text">
                <span>Open playbook</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
            </Card>
          </Link>
        ))}
      </div>

      <section className="mt-10">
        <TokenCostCalculator />
      </section>

      <div className="mt-12">
        <RelatedVideosSection
          title="Context Engineering, Reasoning &amp; Evaluation Talks"
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>

      <section className="mt-10">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Deep-Dive Mastery Guides
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {tutorials.map((tut) => (
            <Link key={tut.slug} href={`/learn/${tut.slug}`}>
              <Card variant="interactive" className="p-6">
                <h3 className="font-editorial text-xl font-semibold text-ink">
                  {tut.title}
                </h3>
                <p className="mt-2 text-sm text-ink-muted">{tut.summary}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
