import {
  CREATIVE_CATEGORIES,
  getCreativeCategoryBySlug,
  type CreativeCategoryEntry,
} from "@/lib/creative-studio";

export interface InteractiveWorkflowStep {
  stepNumber: number;
  stepId: string;
  title: string;
  instructions: string;
  examplePrompt?: string;
  command?: string;
  configSnippet?: string;
  expectedOutput: string;
  verificationChecklist: string[];
}

export interface InteractiveCreativeWorkflow {
  slug: string;
  categorySlug: string;
  categoryName: string;
  level: "beginner" | "intermediate" | "advanced";
  title: string;
  description: string;
  learningObjectives: string[];
  prerequisites: string[];
  estimatedMinutes: number;
  deliverable: string;
  requiredTools: string[];
  recommendedSkills: string[];
  recommendedMcp: string[];
  optionalPlugins: string[];
  steps: InteractiveWorkflowStep[];
  commonMistakes: Array<{ mistake: string; fix: string }>;
  officialDocs: Array<{ label: string; url: string }>;
  toolKeywords: string[];
  videoKeywords: string[];
}

export function slugifyWorkflowTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const AI_VIDEO_DETAILED_STEPS: Record<
  "beginner" | "intermediate" | "advanced",
  InteractiveWorkflowStep[]
> = {
  beginner: [
    {
      stepNumber: 1,
      stepId: "beg-1",
      title: "Select a Topic",
      instructions: "Pick one focused concept that can be explained clearly in under 60 seconds (~140 spoken words).",
      examplePrompt: "List 3 focused 60-second video topics explaining how MCP servers connect Claude to external tools, each with one clear takeaway.",
      expectedOutput: "One approved topic and single-sentence thesis.",
      verificationChecklist: ["Single clear takeaway defined", "Scope fits 60 seconds"],
    },
    {
      stepNumber: 2,
      stepId: "beg-2",
      title: "Define the Target Audience",
      instructions: "Specify who is watching (beginners, developers, creators) and their assumed knowledge.",
      expectedOutput: "Audience profile + tone constraint (e.g., clear, jargon-free).",
      verificationChecklist: ["Audience level stated", "Target aspect ratio chosen (16:9 or 9:16)"],
    },
    {
      stepNumber: 3,
      stepId: "beg-3",
      title: "Write the Script",
      instructions: "Draft a tight spoken script targeting ~140 words per minute with clear visual hooks.",
      examplePrompt: "Write a 140-word spoken script for this topic in a two-column A/V format pairing each sentence with a visual idea.",
      expectedOutput: "130–145 word two-column A/V script.",
      verificationChecklist: ["Word count verified <= 150 words", "Read aloud cleanly without stumbling"],
    },
    {
      stepNumber: 4,
      stepId: "beg-4",
      title: "Divide It into Scenes",
      instructions: "Break the script into 6–8 numbered scenes with exact start/end second counts.",
      expectedOutput: "Numbered scene table totaling 60 seconds.",
      verificationChecklist: ["Every spoken sentence mapped to a scene", "Duration sums to ~60s"],
    },
    {
      stepNumber: 5,
      stepId: "beg-5",
      title: "Generate Shot Prompts",
      instructions: "Author concrete visual prompts with consistent lighting, palette, and framing cues for each scene.",
      expectedOutput: "6–8 shot prompts locked to a consistent visual palette.",
      verificationChecklist: ["Palette & framing consistent across shots"],
    },
    {
      stepNumber: 6,
      stepId: "beg-6",
      title: "Generate Visuals",
      instructions: "Generate or record each scene visual and inspect for visual artifacts or unreadable text.",
      expectedOutput: "Approved clip/still assets per scene.",
      verificationChecklist: ["No distorted text or continuity errors"],
    },
    {
      stepNumber: 7,
      stepId: "beg-7",
      title: "Generate Narration",
      instructions: "Record voiceover or synthesize narration cleanly with even pacing and clear pronunciation.",
      expectedOutput: "Clean mono/stereo WAV voiceover track.",
      verificationChecklist: ["Zero clipping", "Technical terms pronounced accurately"],
    },
    {
      stepNumber: 8,
      stepId: "beg-8",
      title: "Assemble the Video",
      instructions: "Align visual clips to voiceover beats and duck background music at -18 dB under speech.",
      command: "ffmpeg -i visuals.mp4 -i voice.wav -c:v copy -c:a aac -shortest assembled.mp4",
      expectedOutput: "Synchronized rough cut MP4.",
      verificationChecklist: ["Audio and visuals stay in sync from 0s to 60s"],
    },
    {
      stepNumber: 9,
      stepId: "beg-9",
      title: "Add Subtitles",
      instructions: "Generate `.srt` captions, verify technical spellings manually, and keep captions inside mobile safe zones.",
      command: "ffmpeg -i assembled.mp4 -vf \"subtitles=captions.srt\" captioned.mp4",
      expectedOutput: "Captioned MP4 with verified spelling.",
      verificationChecklist: ["All technical names spelled correctly", "No UI overlap"],
    },
    {
      stepNumber: 10,
      stepId: "beg-10",
      title: "Export and Verify",
      instructions: "Normalize loudness to -16 LUFS and audition the final export on both desktop and phone.",
      command: "ffmpeg -i captioned.mp4 -af loudnorm=I=-16:TP=-1.5:LRA=11 final_1080p.mp4",
      expectedOutput: "Final verified 1080p MP4 ready for release.",
      verificationChecklist: ["-16 LUFS audio verified", "Tested on mobile speaker"],
    },
  ],
  intermediate: [
    { stepNumber: 1, stepId: "int-1", title: "Define Visual Style", instructions: "Establish color tokens, typography, and lighting rules in a reusable project brief.", expectedOutput: "Locked style token sheet.", verificationChecklist: ["Color hex & lens cues documented"] },
    { stepNumber: 2, stepId: "int-2", title: "Establish Character & Environment References", instructions: "Create canonical reference prompts/stills for recurring subjects and settings.", expectedOutput: "Reference sheet for continuity.", verificationChecklist: ["Subject traits locked"] },
    { stepNumber: 3, stepId: "int-3", title: "Define Shot Composition", instructions: "Map wide, medium, and close-up angles across narrative beats.", expectedOutput: "Shot composition matrix.", verificationChecklist: ["Varied framing across adjacent shots"] },
    { stepNumber: 4, stepId: "int-4", title: "Create the Storyboard", instructions: "Export SVG or frame-by-frame storyboard panels with timing annotations.", expectedOutput: "Complete annotated storyboard.", verificationChecklist: ["All transitions planned"] },
    { stepNumber: 5, stepId: "int-5", title: "Lock Visual Consistency Parameters", instructions: "Pin aspect ratio, seed/palette cues, and safe margins in structured JSON.", expectedOutput: "Shot-list JSON schema.", verificationChecklist: ["Schema validated"] },
    { stepNumber: 6, stepId: "int-6", title: "Generate Individual Scenes", instructions: "Render scenes sequentially against the locked JSON spec.", expectedOutput: "Scene clip directory.", verificationChecklist: ["All shots rendered"] },
    { stepNumber: 7, stepId: "int-7", title: "Review Continuity", instructions: "Inspect adjacent cuts side-by-side for color, lighting, and prop consistency.", expectedOutput: "Approved shot list.", verificationChecklist: ["Zero jarring color jumps"] },
    { stepNumber: 8, stepId: "int-8", title: "Assemble the Sequence", instructions: "Combine approved clips cleanly via OpenTimelineIO or NLE timeline.", expectedOutput: "Master edit sequence.", verificationChecklist: ["Pacing matches audio beats"] },
    { stepNumber: 9, stepId: "int-9", title: "Add Narration and Sound", instructions: "Mix narration, ambient bed, and subtle transition SFX.", expectedOutput: "Mastered stereo mix.", verificationChecklist: ["Speech intelligible at low volume"] },
    { stepNumber: 10, stepId: "int-10", title: "Export", instructions: "Render archival master + web H.264 delivery with burned `.srt` captions.", command: "ffmpeg -i master.mov -c:v libx264 -crf 18 -af loudnorm=I=-16:TP=-1.5:LRA=11 release.mp4", expectedOutput: "Verified release MP4.", verificationChecklist: ["Final playback checked"] },
  ],
  advanced: [
    { stepNumber: 1, stepId: "adv-1", title: "Define Video Specifications", instructions: "Create a Zod-validated JSON schema defining fps (60), resolution, and brand tokens.", expectedOutput: "Typed `video-spec.ts` contract.", verificationChecklist: ["Typecheck passes"] },
    { stepNumber: 2, stepId: "adv-2", title: "Create Reusable React Compositions", instructions: "Author `<TitleCard>`, `<LowerThird>`, and `<CodeCallout>` Remotion components.", expectedOutput: "Reusable Remotion component library.", verificationChecklist: ["Components render cleanly at frame 0 & mid-frame"] },
    { stepNumber: 3, stepId: "adv-3", title: "Generate Visual Assets", instructions: "Produce B-roll clips and SVG diagrams stored with deterministic content hashes.", expectedOutput: "Hashed asset manifest.", verificationChecklist: ["All asset paths resolve"] },
    { stepNumber: 4, stepId: "adv-4", title: "Build Scene Components", instructions: "Wire `<Sequence from={...} durationInFrames={...}>` blocks from timeline JSON.", expectedOutput: "Composable timeline sequence.", verificationChecklist: ["Zero overlapping audio sequences"] },
    { stepNumber: 5, stepId: "adv-5", title: "Automate Rendering", instructions: "Run headless Remotion CLI renders across 16:9 and 9:16 variants.", command: "npx remotion render src/index.ts Main out/video.mp4 --codec=h264", expectedOutput: "Rendered motion-graphics MP4.", verificationChecklist: ["Exit code 0, zero dropped frames"] },
    { stepNumber: 6, stepId: "adv-6", title: "Assemble Clips with FFmpeg", instructions: "Concatenate Remotion overlays with live B-roll cleanly via FFmpeg filter_complex.", expectedOutput: "Composite video stream.", verificationChecklist: ["Resolution & fps uniform across inputs"] },
    { stepNumber: 7, stepId: "adv-7", title: "Normalize Audio", instructions: "Apply two-pass EBU R128 loudness normalization (`-16 LUFS`).", command: "ffmpeg -i composite.mp4 -af loudnorm=I=-16:TP=-1.5:LRA=11 normalized.mp4", expectedOutput: "Broadcast-safe audio track.", verificationChecklist: ["True peak <= -1.5 dBTP"] },
    { stepNumber: 8, stepId: "adv-8", title: "Validate Output", instructions: "Run `ffprobe` assertions verifying codec, duration, frame rate, and audio streams.", command: "ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate -of json normalized.mp4", expectedOutput: "Passing `ffprobe` JSON audit.", verificationChecklist: ["Dimensions, codec & duration match spec"] },
    { stepNumber: 9, stepId: "adv-9", title: "Generate Final Deliverables", instructions: "Emit final MP4, thumbnail PNG, and `.srt` transcript bundle.", expectedOutput: "Complete release artifact directory.", verificationChecklist: ["All deliverables present"] },
    { stepNumber: 10, stepId: "adv-10", title: "Automate Repeatable Production", instructions: "Wrap the pipeline into a single idempotent npm/CI script parameterized by JSON input.", expectedOutput: "Repeatable CLI video factory.", verificationChecklist: ["Idempotent re-run verified"] },
  ],
};

function buildWorkflowFromCategoryTier(
  category: CreativeCategoryEntry,
  tierIndex: number,
): InteractiveCreativeWorkflow {
  const tier = category.workflowTiers[tierIndex] ?? category.workflowTiers[0];
  const slug = slugifyWorkflowTitle(tier.title);

  if (category.slug === "ai-video-generation") {
    return {
      slug,
      categorySlug: category.slug,
      categoryName: category.name,
      level: tier.level,
      title: tier.title,
      description: tier.summary,
      learningObjectives: [
        `Deliver: ${tier.deliverable}`,
        `Apply ${category.name} best practices from planning to verified export.`,
      ],
      prerequisites: category.prerequisitesAndSoftware,
      estimatedMinutes: tier.level === "beginner" ? 30 : tier.level === "intermediate" ? 60 : 90,
      deliverable: tier.deliverable,
      requiredTools: category.prerequisitesAndSoftware,
      recommendedSkills: category.skillKeywords,
      recommendedMcp: category.toolKeywords.filter((k) => k.includes("mcp") || k === "blender"),
      optionalPlugins: ["FFmpeg CLI", "Remotion"],
      steps: AI_VIDEO_DETAILED_STEPS[tier.level],
      commonMistakes: category.commonMistakes,
      officialDocs: category.officialDocs,
      toolKeywords: category.toolKeywords,
      videoKeywords: category.videoKeywords,
    };
  }

  // Synthesize rich multi-step interactive workflow from the category's verified playbook, stages & prompts
  const steps: InteractiveWorkflowStep[] = [];
  let num = 1;

  for (const guide of category.stepByStepGuide) {
    steps.push({
      stepNumber: num++,
      stepId: `${tier.level}-guide-${num}`,
      title: guide.step,
      instructions: guide.detail,
      examplePrompt:
        num === 2 ? category.examplePrompts[0]?.prompt : undefined,
      expectedOutput: `Completed ${guide.step} milestone aligned with ${tier.title}.`,
      verificationChecklist: [`${guide.step} reviewed and documented`],
    });
  }

  for (const stage of category.stages) {
    steps.push({
      stepNumber: num++,
      stepId: `${tier.level}-${stage.id}`,
      title: stage.title,
      instructions: `${stage.role} Prompt focus: ${stage.promptFocus}`,
      examplePrompt: category.examplePrompts.find((p) => p.level === tier.level)?.prompt,
      command: stage.installCommand,
      configSnippet: stage.configSnippet,
      expectedOutput: stage.expectedOutput ?? `Stage output verified for ${stage.title}.`,
      verificationChecklist: [stage.qualityGate],
    });
  }

  steps.push({
    stepNumber: num++,
    stepId: `${tier.level}-deliverable`,
    title: "Final Verification & Deliverable",
    instructions: `Verify the complete deliverable (${tier.deliverable}) against ${category.name} quality checks before publishing.`,
    expectedOutput: tier.deliverable,
    verificationChecklist: [
      `Deliverable verified: ${tier.deliverable}`,
      "Zero unresolved continuity or technical errors",
    ],
  });

  return {
    slug,
    categorySlug: category.slug,
    categoryName: category.name,
    level: tier.level,
    title: tier.title,
    description: tier.summary,
    learningObjectives: [
      `Complete ${tier.title}`,
      `Produce: ${tier.deliverable}`,
    ],
    prerequisites: category.prerequisitesAndSoftware,
    estimatedMinutes: tier.level === "beginner" ? 30 : tier.level === "intermediate" ? 50 : 75,
    deliverable: tier.deliverable,
    requiredTools: category.prerequisitesAndSoftware,
    recommendedSkills: category.skillKeywords,
    recommendedMcp: category.toolKeywords.filter((k) => k.includes("mcp") || k === "blender"),
    optionalPlugins: category.toolKeywords.slice(0, 3),
    steps,
    commonMistakes: category.commonMistakes,
    officialDocs: category.officialDocs,
    toolKeywords: category.toolKeywords,
    videoKeywords: category.videoKeywords,
  };
}

export function listWorkflowSummariesForCategory(categorySlug: string) {
  const category = getCreativeCategoryBySlug(categorySlug);
  if (!category) return [];
  return category.workflowTiers.map((tier, idx) => {
    const wf = buildWorkflowFromCategoryTier(category, idx);
    return {
      slug: wf.slug,
      level: tier.level,
      title: tier.title,
      summary: tier.summary,
      deliverable: tier.deliverable,
      stepCount: wf.steps.length,
      estimatedMinutes: wf.estimatedMinutes,
      href: `/creative-studio/${category.slug}/workflows/${wf.slug}`,
    };
  });
}

export function getInteractiveWorkflow(
  categorySlug: string,
  workflowSlug: string,
): InteractiveCreativeWorkflow | null {
  const category = getCreativeCategoryBySlug(categorySlug);
  if (!category) return null;

  for (let i = 0; i < category.workflowTiers.length; i++) {
    const wf = buildWorkflowFromCategoryTier(category, i);
    if (wf.slug === workflowSlug || wf.level === workflowSlug) {
      return wf;
    }
  }
  return null;
}

export function listAllCreativeWorkflowPaths(): Array<{
  categorySlug: string;
  workflowSlug: string;
}> {
  const out: Array<{ categorySlug: string; workflowSlug: string }> = [];
  for (const cat of CREATIVE_CATEGORIES) {
    for (const tier of cat.workflowTiers) {
      out.push({
        categorySlug: cat.slug,
        workflowSlug: slugifyWorkflowTitle(tier.title),
      });
    }
  }
  return out;
}
