import Link from "next/link";
import { Film, Image, Layers, Mic, Scissors, Sparkles, Video } from "lucide-react";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { listTutorialsMetadata } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const CREATIVE_DISCIPLINES = [
  { name: "Motion Graphics", desc: "Generate Remotion React timelines, kinetic typography, and easing curves with Claude.", icon: Sparkles },
  { name: "Video Creation", desc: "Script pacing, B-roll shot lists, captions, and multi-track assembly.", icon: Video },
  { name: "Film Production", desc: "Pre-visualization storyboards, lighting plots, call sheets, and continuity notes.", icon: Film },
  { name: "Short-Form Reels", desc: "Hook retention beats, 9:16 safe-zone framing, and automated chaptering.", icon: Scissors },
  { name: "Image Generation", desc: "Structured prompt grammars, negative constraints, and style consistency bibles.", icon: Image },
  { name: "3D Workflows", desc: "Blender Python (`bpy`) scene setup, shader node graphs, and camera rigging.", icon: Layers },
  { name: "Audio Workflows", desc: "Voiceover script timing, SFX cue sheets, FFmpeg loudness normalization, and stems.", icon: Mic },
  { name: "Design & Editing", desc: "Editorial color tokens, Figma/SVG layout generation, and DaVinci XML cut lists.", icon: Film },
];

export default async function CreativeStudioPage() {
  const { tutorials } = await listTutorialsMetadata({ module: "creative_studio" });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Creative Studio" }]} />

      <div className="border-b border-edge pb-8">
        <Badge tone="terracotta">Creative Studio</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          Motion Graphics, Film, 3D, Audio &amp; Visual Design Workflows
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          Practical production playbooks pairing Claude&apos;s structured reasoning
          with Remotion, Blender, FFmpeg, and nonlinear video editors.
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {CREATIVE_DISCIPLINES.map((d) => {
          const Icon = d.icon;
          return (
            <Card key={d.name} className="p-5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="font-editorial mt-3 text-lg font-semibold text-ink">
                {d.name}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{d.desc}</p>
            </Card>
          );
        })}
      </div>

      <section className="mt-12">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Creative Studio Guides &amp; Workflows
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
    </div>
  );
}
