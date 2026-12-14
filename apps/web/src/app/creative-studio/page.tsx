import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Box,
  Film,
  Image as ImageIcon,
  Mic,
  Music,
  PenTool,
  Radio,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Video,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { auth } from "@/auth";
import { BuildTopologyLazy } from "@/components/build/BuildTopologyLazy";
import { ToolCard } from "@/components/catalog/ToolCard";
import { WorkflowVisualizer, type WorkflowStage } from "@/components/interactive/WorkflowVisualizer";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { enrichStagesWithMarketly } from "@/lib/build-disciplines";
import { listPublishedTools, listTutorialsMetadata, listTopPublishedTools } from "@/lib/catalog";
import { CREATIVE_CATEGORIES } from "@/lib/creative-studio";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

const ICON_MAP: Record<string, LucideIcon> = {
  Sparkles,
  Video,
  Film,
  Scissors,
  Image: ImageIcon,
  PenTool,
  Box,
  Mic,
  Music,
  Radio,
  SlidersHorizontal,
  Workflow,
  BookOpen,
};

const STUDIO_PIPELINE_STAGES: WorkflowStage[] = [
  {
    id: "brief",
    title: "1. Creative Brief",
    role: "Lock audience, format aspect ratios (16:9 / 9:16), color palette tokens, and honest narrative stakes.",
    modelRecommendation: "Claude Sonnet / Projects",
    toolsAndSkills: ["Claude Projects", "Design Token Specs"],
    promptFocus: "Keep fixed visual style constraints and safe margins in a concise Project brief.",
    qualityGate: "Clear 1-sentence thesis before touching assets.",
  },
  {
    id: "plan",
    title: "2. Planning & Script",
    role: "Translate creative goals into timed two-column A/V scripts (~140 wpm) and shot/beat matrices.",
    modelRecommendation: "Claude Sonnet",
    toolsAndSkills: ["A/V Script Skill", "CSV / Markdown Export"],
    promptFocus: "Enforce visual proof alongside every spoken beat.",
    qualityGate: "Word count matches target duration budget cleanly.",
  },
  {
    id: "storyboard",
    title: "3. Storyboard & Rig",
    role: "Author SVG lighting plots, Remotion keyframes, or Blender `bpy` setup scripts.",
    modelRecommendation: "Claude Code + Artifacts",
    toolsAndSkills: ["Artifacts SVG", "Remotion", "Blender bpy"],
    promptFocus: "Preview frame 0 and transitions early cleanly.",
    qualityGate: "Audit contrast, framing, and safe-zones before batch runs.",
  },
  {
    id: "assembly",
    title: "4. Assets, Edit & Export",
    role: "Run two-pass `-16/-14 LUFS` FFmpeg normalization, padded NLE XML assemblies, and automated verification.",
    modelRecommendation: "FFmpeg / CLI + Human QA",
    toolsAndSkills: ["FFmpeg loudnorm", "OpenTimelineIO", "Figma / Canva Connectors"],
    promptFocus: "Keep renders idempotent via content hashes and preserve source masters.",
    qualityGate: "Human visual & audio audition on desktop and mobile before publishing.",
  },
];

export default async function CreativeStudioPage() {
  const [session, { tutorials }, { tools }, { tools: allTools }, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    listTutorialsMetadata({ module: "creative_studio" }),
    listPublishedTools({ category: "creative-production", limit: 6, withCount: false }),
    listTopPublishedTools(),
    getRelatedVideosForTopic(["design", "creative", "video", "blender", "claude"], {
      limit: 3,
    }),
  ]);
  const enrichedPipeline = enrichStagesWithMarketly(STUDIO_PIPELINE_STAGES, allTools);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Creative Studio" }]} />

      <div className="border-b border-edge pb-8">
        <Badge tone="terracotta">Interactive Creative Studio · 13 Production Disciplines</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink sm:text-5xl">
          Motion Graphics, Film, 3D, Audio &amp; Visual Design Workflows
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-muted sm:text-base">
          Select any creative discipline below for category-specific workflow blueprints, interactive
          stage breakdowns, copy-ready prompts, Skills &amp; Connectors, capstone projects, and
          curated video tutorials pairing Claude with Remotion, Blender, FFmpeg, Figma, and Canva.
        </p>
        <SectionNav section="build" />
      </div>

      {/* Interactive Category Grid (All 13 Clickable Categories) */}
      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Explore All {CREATIVE_CATEGORIES.length} Creative Studio Disciplines
          </h2>
          <span className="text-xs text-ink-subtle">
            Every discipline opens a dedicated workflow environment
          </span>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CREATIVE_CATEGORIES.map((category) => {
            const Icon = ICON_MAP[category.iconName] ?? Film;
            return (
              <Link
                key={category.slug}
                href={`/creative-studio/${category.slug}`}
                className="block h-full"
              >
                <Card variant="interactive" className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <Badge tone="neutral">{category.accentLabel}</Badge>
                    </div>
                    <h3 className="font-editorial mt-4 text-xl font-semibold text-ink">
                      {category.name}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                      {category.tagline}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-edge pt-3 text-xs font-medium text-accent-text">
                    <span>Open interactive guide &amp; prompts</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Interactive 3D Creative Pipeline Topology */}
      <section className="mt-8">
        <BuildTopologyLazy
          title="Creative Production Pipeline — Brief, Script, Assets & Export"
          nodes={[
            { label: "Creative Brief", sub: "Tone · Aspect · Tokens" },
            { label: "Script & Shots", sub: "Two-column A/V · Storyboard" },
            { label: "Assets & 3D", sub: "Blender MCP · Remotion · Audio" },
            { label: "Master & QA", sub: "-16 LUFS · Captions · Verify" },
          ]}
        />
      </section>

      {/* Interactive End-to-End Studio Workflow */}
      <section className="mt-10">
        <WorkflowVisualizer
          title="Creative Brief to Master Export Pipeline"
          subtitle="Click each production stage to inspect Claude's role, Skills/tools involved, prompt constraints, and quality checks."
          stages={enrichedPipeline}
        />
      </section>

      {/* Generated Demonstration Gallery */}
      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <Badge tone="neutral">Generated Visual Demonstrations</Badge>
            <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
              Reference Storyboard, Motion &amp; 3D Studies
            </h2>
          </div>
          <span className="text-xs text-ink-subtle">
            Explicitly labeled generated educational demonstrations
          </span>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/creative-studio/motion-graphics",
              img: "/images/creative/motion-graphics-demo.jpg",
              title: "Motion Graphics Timeline",
              caption: "Generated visual demonstration — Remotion keyframes & typography curve.",
            },
            {
              href: "/creative-studio/film-production",
              img: "/images/creative/film-storyboard-demo.jpg",
              title: "Film Pre-Vis Storyboard",
              caption: "Generated visual demonstration — 3-panel lighting & shot sequence.",
            },
            {
              href: "/creative-studio/3d-modelling-and-animation",
              img: "/images/creative/3d-workflow-demo.jpg",
              title: "3D Wireframe to PBR",
              caption: "Generated visual demonstration — Mesh topology to AgX terracotta shading.",
            },
            {
              href: "/creative-studio/graphic-design",
              img: "/images/creative/graphic-design-demo.jpg",
              title: "Editorial Grid System",
              caption: "Generated visual demonstration — Modular scale & WCAG swatches.",
            },
          ].map((item) => (
            <Link key={item.href} href={item.href}>
              <Card variant="interactive" className="h-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.img}
                  alt={item.title}
                  className="aspect-video w-full object-cover"
                />
                <div className="p-4">
                  <h3 className="font-editorial text-base font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">{item.caption}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Related Creative Tools from Verified Catalog */}
      {tools.length > 0 && (
        <section className="mt-12">
          <div className="flex items-end justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              Creative Plugins, Connectors &amp; Tools
            </h2>
            <Link href="/discover" className="text-xs font-medium text-accent-text hover:underline">
              Browse Full Directory &rarr;
            </Link>
          </div>
          <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>
      )}

      {/* Related Videos */}
      <div className="mt-12">
        <RelatedVideosSection
          title="Creative &amp; Workflow Video Tutorials"
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>

      {/* Editorial Guides */}
      {tutorials.length > 0 && (
        <section className="mt-12">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Creative Studio Guides &amp; Playbooks
          </h2>
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {tutorials.map((tut) => (
              <Link key={tut.slug} href={`/learn/${tut.slug}`}>
                <Card variant="interactive" className="p-6">
                  <Badge tone="terracotta">{tut.estimatedMinutes} min</Badge>
                  <h3 className="font-editorial mt-3 text-xl font-semibold text-ink">
                    {tut.title}
                  </h3>
                  <p className="mt-2 text-sm text-ink-muted">{tut.summary}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
