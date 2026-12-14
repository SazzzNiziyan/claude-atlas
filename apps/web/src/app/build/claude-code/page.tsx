import Link from "next/link";
import { Compass, ExternalLink, GraduationCap, Terminal, Workflow } from "lucide-react";
import { auth } from "@/auth";
import { ClaudeCodeCoursesClient } from "@/components/build/ClaudeCodeCoursesClient";
import { NewToClaudeOnboarding } from "@/components/build/NewToClaudeOnboarding";
import { WorkflowVisualizer } from "@/components/interactive/WorkflowVisualizer";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import {
  CLAUDE_CODE_COURSES,
  CLAUDE_CODE_WORKFLOWS,
  enrichStagesWithMarketly,
} from "@/lib/build-disciplines";
import { listTopPublishedTools } from "@/lib/catalog";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function ClaudeCodeStudioPage() {
  const [session, { tools }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listTopPublishedTools(),
    getRelatedVideosForTopic(["claude code", "mcp", "skill", "terminal"], { limit: 3 }),
  ]);

  const enrichedWorkflows = CLAUDE_CODE_WORKFLOWS.map((wf) => ({
    ...wf,
    stages: enrichStagesWithMarketly(wf.stages, tools),
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Build", href: "/build" },
          { label: "Claude Code Studio" },
        ]}
      />

      {/* Hero Section */}
      <div className="border-b border-edge pb-8">
        <Badge tone="terracotta">
          <Terminal className="mr-1 inline h-3 w-3" /> Claude Code Studio
        </Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Build Anything with Claude Code
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink-muted">
          From your first terminal command to production-grade AI-assisted engineering.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="#onboarding"
            className="inline-flex items-center gap-2 rounded-lg bg-terracotta px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-terracotta-dark"
          >
            <Compass className="h-4 w-4" />
            Start from Zero
          </a>
          <a
            href="#courses"
            className="inline-flex items-center gap-2 rounded-lg border border-edge bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-terracotta"
          >
            <GraduationCap className="h-4 w-4 text-terracotta" />
            Follow a Learning Path
          </a>
          <a
            href="#workflows"
            className="inline-flex items-center gap-2 rounded-lg border border-edge bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-terracotta"
          >
            <Workflow className="h-4 w-4 text-terracotta" />
            Explore Practical Workflows
          </a>
          <Link
            href="/marketly?q=claude+code"
            className="inline-flex items-center gap-2 rounded-lg border border-edge bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-terracotta"
          >
            <ExternalLink className="h-4 w-4 text-terracotta" />
            Find Tools in Marketly
          </Link>
        </div>

        <SectionNav section="build" />
      </div>

      {/* 3 Structured Courses */}
      <section id="courses" className="mt-10 scroll-mt-24">
        <div className="mb-5">
          <Badge tone="neutral">3 Structured Learning Tracks</Badge>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink sm:text-3xl">
            Claude Code Curriculum (Beginner to Production)
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Expand any track to follow step-by-step lessons, copy CLI commands, and save your
            completed lessons.
          </p>
        </div>
        <ClaudeCodeCoursesClient courses={CLAUDE_CODE_COURSES} />
      </section>

      {/* 3 Practical 10-Stage Workflows */}
      <section id="workflows" className="mt-12 scroll-mt-24 space-y-8">
        <div>
          <Badge tone="terracotta">3 Practical 10-Stage Workflows</Badge>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink sm:text-3xl">
            End-to-End Claude Code Engineering Blueprints
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Click any stage node to inspect inputs, outputs, prompts, verification checklists, and
            live Marketly tool matches.
          </p>
        </div>

        {enrichedWorkflows.map((wf) => (
          <WorkflowVisualizer
            key={wf.id}
            title={wf.title}
            subtitle={wf.subtitle}
            stages={wf.stages}
          />
        ))}
      </section>

      {/* Guided Onboarding */}
      <section className="mt-12 scroll-mt-24">
        <NewToClaudeOnboarding isAuthenticated={Boolean(session?.user?.id)} />
      </section>

      {/* Related Videos */}
      <div className="mt-12">
        <RelatedVideosSection
          title="Watch Claude Code Tutorials & Workflows"
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>
    </div>
  );
}
