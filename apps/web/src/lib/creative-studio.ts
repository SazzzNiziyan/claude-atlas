import type { WorkflowStage } from "@/components/interactive/WorkflowVisualizer";

export interface CreativePromptExample {
  title: string;
  level: "beginner" | "intermediate" | "advanced";
  prompt: string;
  expectedOutput: string;
}

export interface CreativeWorkflowTier {
  level: "beginner" | "intermediate" | "advanced";
  title: string;
  summary: string;
  deliverable: string;
}

export interface CreativeCategoryEntry {
  slug: string;
  name: string;
  tagline: string;
  iconName: string;
  accentLabel: string;
  introduction: string;
  practicalUseCases: string[];
  workflowTiers: CreativeWorkflowTier[];
  stepByStepGuide: Array<{ step: string; detail: string }>;
  stages: WorkflowStage[];
  architectureSummary: string;
  architectureNodes: Array<{ label: string; sublabel: string }>;
  demoImage?: {
    src: string;
    alt: string;
    caption: string;
  };
  toolKeywords: string[];
  skillKeywords: string[];
  videoKeywords: string[];
  officialDocs: Array<{ label: string; url: string }>;
  examplePrompts: CreativePromptExample[];
  practicalExercises: string[];
  completeProject: {
    title: string;
    objective: string;
    deliverables: string[];
  };
  prerequisitesAndSoftware: string[];
  commonMistakes: Array<{ mistake: string; fix: string }>;
  relatedLearningPathSlug: string;
}

export const CREATIVE_CATEGORIES: CreativeCategoryEntry[] = [
  {
    slug: "ai-video-generation",
    name: "AI Video Generation",
    tagline: "Turn concepts into scripted, narrated, storyboarded, and edited AI videos with 10 structured stages.",
    iconName: "Video",
    accentLabel: "10-Stage AI Video",
    introduction:
      "AI video generation works best when broken into deterministic stages rather than one giant prompt. Claude handles concept framing, two-column A/V scripting, shot breakdowns, narration pacing, asset prompts, captioning, and final FFmpeg verification.",
    practicalUseCases: [
      "Product explainers and educational micro-documentaries generated from structured briefs",
      "Consistent character & visual continuity sheets across multi-shot AI video prompts",
      "Automated FFmpeg assembly combining AI B-roll, voiceover, music stems, and burned captions",
    ],
    workflowTiers: [
      {
        level: "beginner",
        title: "60-Second Concept-to-Video Explainer",
        summary: "Write a 140-word script, generate 6 shot prompts, narrate cleanly, and assemble in an NLE or FFmpeg.",
        deliverable: "1080p MP4 explainer with synchronized voiceover and captions.",
      },
      {
        level: "intermediate",
        title: "Consistent Multi-Scene Storyboard Pipeline",
        summary: "Lock style tokens, aspect ratios, and voiceover timing cues before generating B-roll clips.",
        deliverable: "Shot-list JSON + timecoded `.srt` + final color-matched edit.",
      },
      {
        level: "advanced",
        title: "Programmatic Remotion + FFmpeg Video Factory",
        summary: "Combine Claude-generated React overlays with AI B-roll and automated `-16 LUFS` loudness mastering.",
        deliverable: "Reproducible CLI video build pipeline.",
      },
    ],
    stepByStepGuide: [
      { step: "1. Lock Concept & Audience", detail: "Define one clear takeaway and target aspect ratio (16:9 or 9:16)." },
      { step: "2. Write Timed Two-Column Script", detail: "Pair every spoken sentence (~140 wpm) with an explicit visual shot." },
      { step: "3. Generate & Inspect Assets", detail: "Generate keyframes/clips per scene, rejecting continuity drift early." },
      { step: "4. Master Audio, Captions & Export", detail: "Normalize voiceover, duck background music, burn readable captions, and verify playback." },
    ],
    stages: [
      { id: "aiv-1", title: "1. Concept", role: "Define thesis, audience, and target runtime.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Creative Brief"], promptFocus: "State one concrete viewer takeaway.", qualityGate: "Approved 3-line concept.", marketlyQuery: "claude" },
      { id: "aiv-2", title: "2. Script", role: "Draft timed two-column A/V script at ~140 words/min.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["A/V Script Skill"], promptFocus: "Keep sentences crisp for spoken delivery.", qualityGate: "Word count matches duration.", dependsOn: ["aiv-1"], marketlyQuery: "writing" },
      { id: "aiv-3", title: "3. Scene Breakdown", role: "Split script into numbered shots with camera & mood cues.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Shot List JSON"], promptFocus: "Maintain consistent palette and lens cues.", qualityGate: "Every beat has a visual.", dependsOn: ["aiv-2"], marketlyQuery: "video" },
      { id: "aiv-4", title: "4. Voiceover", role: "Record or synthesize narration and check pronunciation.", modelRecommendation: "TTS / Studio Mic", toolsAndSkills: ["Voice Synthesis", "Audition"], promptFocus: "Mark pauses and emphasis in script.", qualityGate: "Zero clipping or mispronunciations.", dependsOn: ["aiv-3"], marketlyQuery: "audio" },
      { id: "aiv-5", title: "5. Visual / B-roll Generation", role: "Generate AI video clips, stills, or Remotion graphics per shot.", modelRecommendation: "Video Gen + Remotion", toolsAndSkills: ["Remotion", "Image/Video Gen"], promptFocus: "Verify temporal stability and hands/text.", qualityGate: "All shots visually coherent.", dependsOn: ["aiv-3"], marketlyQuery: "video" },
      { id: "aiv-6", title: "6. Music & SFX", role: "Select licensed stems and spot subtle transitions.", modelRecommendation: "Audio Mastering", toolsAndSkills: ["Music Stems", "SFX"], promptFocus: "Keep music -18 dB under speech.", qualityGate: "Clear vocal intelligibility.", dependsOn: ["aiv-4"], marketlyQuery: "audio" },
      { id: "aiv-7", title: "7. Editing & Assembly", role: "Align cuts to voiceover beats and add motion callouts.", modelRecommendation: "FFmpeg / NLE", toolsAndSkills: ["OpenTimelineIO", "FFmpeg"], promptFocus: "Trim dead air cleanly.", qualityGate: "Smooth pacing on desktop & mobile.", dependsOn: ["aiv-5", "aiv-6"], marketlyQuery: "ffmpeg" },
      { id: "aiv-8", title: "8. Captions", role: "Generate accurate `.srt` subtitles and style safe-zone overlays.", modelRecommendation: "Whisper + Claude", toolsAndSkills: ["SRT Captions", "FFmpeg"], promptFocus: "Check technical spellings manually.", qualityGate: "Zero overlapping UI text.", dependsOn: ["aiv-7"], marketlyQuery: "video" },
      { id: "aiv-9", title: "9. Export", role: "Render H.264/H.265 master with `-16 LUFS` integrated loudness.", modelRecommendation: "FFmpeg CLI", toolsAndSkills: ["FFmpeg loudnorm"], promptFocus: "Preserve archival ProRes/high-bitrate master.", qualityGate: "Target bitrate & LUFS verified.", dependsOn: ["aiv-8"], marketlyQuery: "ffmpeg" },
      { id: "aiv-10", title: "10. Verification", role: "Audition full export on phone & desktop speakers before release.", modelRecommendation: "Human QA", toolsAndSkills: ["QA Checklist"], promptFocus: "Verify aspect framing and disclosures.", qualityGate: "Signed off for publishing.", dependsOn: ["aiv-9"], marketlyQuery: "video" },
    ],
    architectureSummary: "Concept -> Script -> Scene JSON -> Voiceover + B-roll -> Music/SFX -> Assembly -> Captions -> Master Export -> Human QA",
    architectureNodes: [
      { label: "Concept & Script", sublabel: "Timed A/V ~140wpm" },
      { label: "Scenes & Voice", sublabel: "Shot list + TTS" },
      { label: "B-roll & Edit", sublabel: "FFmpeg / Remotion" },
      { label: "Verify & Ship", sublabel: "-16 LUFS + Captions" },
    ],
    toolKeywords: ["video", "remotion", "ffmpeg", "media", "creative"],
    skillKeywords: ["video", "script", "creative", "media"],
    videoKeywords: ["video", "creative", "claude", "filmmaking"],
    officialDocs: [
      { label: "FFmpeg Documentation", url: "https://ffmpeg.org/documentation.html" },
      { label: "Remotion Docs", url: "https://www.remotion.dev/docs" },
    ],
    examplePrompts: [
      {
        title: "Timed 60s AI Video Breakdown",
        level: "beginner",
        prompt: "Turn this 140-word product summary into a 6-shot two-column A/V script with camera framing notes and narration timing.",
        expectedOutput: "Structured markdown table with Shot #, Spoken Line, Duration (s), and Visual Prompt.",
      },
    ],
    practicalExercises: [
      "Convert a technical blog post into a 6-shot AI video storyboard with exact second counts.",
    ],
    completeProject: {
      title: "60-Second Claude Feature Walkthrough Video",
      objective: "Produce a narrated, captioned 1080p walkthrough from script to verified MP4.",
      deliverables: ["A/V script", "6-shot prompt sheet", "Normalized MP4 + .srt captions"],
    },
    prerequisitesAndSoftware: ["Claude / Claude Code", "FFmpeg", "Optional: Remotion or NLE"],
    commonMistakes: [
      { mistake: "Generating video clips before locking narration timing.", fix: "Lock spoken duration first so visuals match exact beat lengths." },
    ],
    relatedLearningPathSlug: "claude-creative-workflows",
  },
  {
    slug: "motion-graphics",
    name: "Motion Graphics",
    tagline: "Build declarative Remotion React compositions, spring physics, kinetic typography, and SVG morph pipelines with Claude.",
    iconName: "Sparkles",
    accentLabel: "Declarative Animation",
    introduction:
      "Motion graphics becomes version-controlled engineering when paired with Claude. Instead of manually keyframing dozens of lower-thirds or data callouts, you feed scene timing specs and typography tokens into Claude Code to author deterministic React + Remotion or SVG SMIL/CSS compositions rendered headlessly via FFmpeg.",
    practicalUseCases: [
      "Product launch hero loops & UI callout sequences authored directly from design tokens",
      "Dynamic data-driven chart explainers fed by JSON specs",
      "Consistent branded kinetic title systems exported at 60 fps",
    ],
    workflowTiers: [
      {
        level: "beginner",
        title: "Single Scene Kinetic Typography",
        summary: "Translate a 15-second voiceover script and brand palette into a 3-layer Remotion `<Sequence>` component.",
        deliverable: "1080p MP4 intro card rendered cleanly with deterministic spring easings.",
      },
      {
        level: "intermediate",
        title: "Reusable Component Library + Subtitles",
        summary: "Generate shared `<CalloutCard>`, `<LowerThird>`, and `.srt`-driven caption components wired to TypeScript props.",
        deliverable: "Typed props schema + multi-aspect (16:9 / 9:16) scene bundle.",
      },
      {
        level: "advanced",
        title: "Automated Data-Driven Render Pipeline",
        summary: "Connect GitHub releases or analytics JSON through a Claude script to render 50 bespoke video variants headlessly.",
        deliverable: "Automated CLI render queue verifying frame drops and safe margins.",
      },
    ],
    stepByStepGuide: [
      { step: "1. Lock Design Tokens", detail: "Export exact light/dark surface colors, type scale, and safe margins into a `tokens.ts` file before generating keyframes." },
      { step: "2. Author Typed Frame Contracts", detail: "Ask Claude to define strict `fps`, `durationInFrames`, and Zod props schema first." },
      { step: "3. Build Sequence Timing", detail: "Map beat timestamps (`t0 = 0`, `t1 = 90` frames) into explicit `<Sequence from={...} durationInFrames={...}>` blocks." },
      { step: "4. Preview & Render", detail: "Inspect frame 0, mid-transition frames, and end state in headless Chromium before running `npx remotion render`." },
    ],
    stages: [
      {
        id: "mg-brief",
        title: "Brief & Rhythm",
        role: "Convert message hierarchy and timing cues into exact frame budgets at 30 or 60 fps.",
        modelRecommendation: "Claude Sonnet",
        toolsAndSkills: ["frontend-design", "Remotion Specs"],
        promptFocus: "Enforce exact frame counts, readability dwell times, and motion restraint.",
        qualityGate: "Verify readability dwell >= 1.8s per title card before rendering.",
      },
      {
        id: "mg-code",
        title: "TSX Compositions",
        role: "Claude Code authors deterministic `interpolate()` and `spring()` React components without layout thrash.",
        modelRecommendation: "Claude Code + Sonnet",
        toolsAndSkills: ["Claude Code", "Remotion", "TypeScript"],
        promptFocus: "Keep animation transforms GPU-composited (`transform`, `opacity`) only.",
        qualityGate: "Run `tsc --noEmit` on composition props schema.",
      },
      {
        id: "mg-render",
        title: "Batch Export",
        role: "Headless Chromium + FFmpeg outputs crisp H.264/ProRes masters for web or NLE assembly.",
        modelRecommendation: "CLI / Deterministic",
        toolsAndSkills: ["FFmpeg", "Playwright / Chromium"],
        promptFocus: "Confirm pixel dimensions, color space, and frame zero poster thumbnail.",
        qualityGate: "Verify output file duration matches frame count / fps exactly.",
      },
    ],
    architectureSummary: "Design Tokens + Script -> Zod Schema -> React/Remotion Sequence -> Chromium Frame Rasterizer -> FFmpeg H.264 Export",
    architectureNodes: [
      { label: "Tokens & Script", sublabel: "Colors, fonts, beat sheet" },
      { label: "Claude Code TSX", sublabel: "spring() & interpolate()" },
      { label: "Still Audit", sublabel: "Frames 0, mid, peak" },
      { label: "FFmpeg Render", sublabel: "MP4 / ProRes master" },
    ],
    demoImage: {
      src: "/images/creative/motion-graphics-demo.jpg",
      alt: "Generated visual demonstration of a React Remotion motion graphics composition timeline",
      caption: "Generated visual demonstration — Editorial motion timeline & kinetic typography layout.",
    },
    toolKeywords: ["remotion", "design", "figma", "canva", "frontend"],
    skillKeywords: ["frontend", "design", "claude-design"],
    videoKeywords: ["claude", "design", "skill", "workflow"],
    officialDocs: [
      { label: "Anthropic Artifacts & Code Generation Docs", url: "https://platform.claude.com/docs/en/build-with-claude/overview" },
      { label: "Remotion Official Documentation", url: "https://www.remotion.dev/docs/" },
    ],
    examplePrompts: [
      {
        title: "Spring Kinetic Title Sequence",
        level: "beginner",
        prompt:
          "Write a Remotion 4.0 React component (1920x1080, 60fps, 180 frames) animating a headline '#242321' on ivory '#F5F1E8' with a terracotta accent underline bar using damping:18 spring physics.",
        expectedOutput: "Type-safe `.tsx` file registering props, spring interpolation, and zero CSS transitions.",
      },
      {
        title: "Accessible Data Chart Scene",
        level: "intermediate",
        prompt:
          "Generate a reusable <AnimatedMetricBar /> SVG component accepting { label, value, maxValue }[] validated by Zod, staggering entrance by 12 frames each with numeric tabular alignment.",
        expectedOutput: "Reusable component + sample props JSON ready for batch CLI rendering.",
      },
    ],
    practicalExercises: [
      "Build a 5-second title card using only `transform` and `opacity` transforms so frames never jitter.",
      "Render still screenshots at frame 0, 45, and 120 to catch text truncation cleanly.",
    ],
    completeProject: {
      title: "Automated Product Changelog Video Generator",
      objective: "Turn Markdown release notes into a branded 30-second motion graphic video via Remotion.",
      deliverables: ["Typed JSON schema for release bullets", "3-scene Remotion template", "Single-command render script"],
    },
    prerequisitesAndSoftware: ["Node.js 20+", "FFmpeg CLI", "Remotion 4.x", "Claude Code or Claude Web Artifacts"],
    commonMistakes: [
      { mistake: "Using CSS `@keyframes` inside Remotion", fix: "Always derive every pixel from `useCurrentFrame()` and `interpolate()` so frame-by-frame headless capture stays deterministic." },
      { mistake: "Unbounded text strings overflowing safe margins", fix: "Clamp headlines in Zod schemas and inspect rendered still frames before full video render." },
    ],
    relatedLearningPathSlug: "master-claude-code",
  },
  {
    slug: "video-production",
    name: "Video Production",
    tagline: "Orchestrate pre-production briefs, two-column A/V scripts, B-roll matrices, teleprompter prep, and shoot schedules.",
    iconName: "Video",
    accentLabel: "End-to-End Video",
    introduction:
      "Effective video production hinges on clear alignment between spoken narrative and visual proof before a camera rolls. Claude structures dual-column A/V scripts, estimates true spoken runtime (~140 wpm), maps B-roll coverage against every technical claim, and catches missing assets before shoot day.",
    practicalUseCases: [
      "Developer walkthroughs & technical launch explainers with timed screen-capture cues",
      "Interview & documentary production packets with B-roll cutaway checklists",
      "Multi-location shoot schedules balancing lighting changes and gear setups",
    ],
    workflowTiers: [
      { level: "beginner", title: "Timed A/V Script", summary: "Turn rough bullet points into a two-column Audio / Visual script capped at 3 minutes.", deliverable: "Formatted CSV/Markdown A/V script with word count timings." },
      { level: "intermediate", title: "Shot List + B-Roll Coverage Matrix", summary: "Pair every paragraph with exact screen recordings, camera focal lengths, and graphic overlays.", deliverable: "Consolidated camera/capture checklist sorted by setup." },
      { level: "advanced", title: "Multi-Deliverable Mastering Spec", summary: "Plan simultaneous capture framing for 16:9 YouTube master and 9:16 vertical cuts.", deliverable: "4K framing template + post-production XML assembly plan." },
    ],
    stepByStepGuide: [
      { step: "1. Lock Viewer Takeaway", detail: "State the one concrete concept the viewer should retain in 3–8 minutes." },
      { step: "2. Draft Two-Column A/V Script", detail: "Never write voiceover without explicitly specifying what fills the screen simultaneously." },
      { step: "3. Group Captures by Setup", detail: "Sort shots by lighting/terminal state so you capture all screen demos in one pass." },
      { step: "4. Post-Shoot Verification", detail: "Generate ingest folder conventions (`01_A_CAM`, `02_SCREEN`, `03_AUDIO`) and FFmpeg checksum scripts." },
    ],
    stages: [
      { id: "vp-concept", title: "Treatment & Runtime", role: "Calibrate hook, thesis, and strict word-count runtime budget.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Projects", "Script Outline"], promptFocus: "Hold dialogue to ~135–150 words per minute.", qualityGate: "Flag abstract narration lacking a matching visual shot." },
      { id: "vp-shotlist", title: "Shot & B-Roll Matrix", role: "Generate shoot-order checklists minimizing lighting and screen-state switches.", modelRecommendation: "Claude Haiku / Sonnet", toolsAndSkills: ["CSV Table Export", "Asana / Notion Connectors"], promptFocus: "Tag required screen sizes, camera angles, and props.", qualityGate: "Every script block has >= 1 paired primary/backup visual." },
      { id: "vp-ingest", title: "Ingest & Rough Cut", role: "Organize recorded takes cleanly with transcript timestamps ready for assembly.", modelRecommendation: "Claude Code + FFmpeg", toolsAndSkills: ["FFmpeg", "OpenTimelineIO"], promptFocus: "Preserve original timecode and camera roll IDs.", qualityGate: "Verify audio sample rate consistency (48 kHz) across sources." },
    ],
    architectureSummary: "Brief -> Timed A/V Script -> Setup-Grouped Shot List -> Synchronized Capture -> 48kHz Master Ingest",
    architectureNodes: [
      { label: "Production Brief", sublabel: "Audience & runtime goal" },
      { label: "2-Col A/V Script", sublabel: "Voiceover + Screen/Cam" },
      { label: "Setup Shot List", sublabel: "Grouped by lighting" },
      { label: "Ingest Manifest", sublabel: "48kHz audio + proxy" },
    ],
    demoImage: {
      src: "/images/creative/film-storyboard-demo.jpg",
      alt: "Generated visual demonstration of a structured multi-panel production storyboard and camera blocking notes",
      caption: "Generated visual demonstration — Production storyboard sequence & camera directional notes.",
    },
    toolKeywords: ["video", "script", "connector", "asana"],
    skillKeywords: ["video", "content", "planning"],
    videoKeywords: ["claude", "mastering", "workflow"],
    officialDocs: [
      { label: "Claude Projects & Context Organization", url: "https://support.claude.com/" },
      { label: "AI Fluency for Creative Work (Claude Academy)", url: "https://academy.claude.com/courses/ai-fluency-for-creative-work" },
    ],
    examplePrompts: [
      {
        title: "Two-Column A/V Script Generator",
        level: "beginner",
        prompt:
          "Convert this technical outline into a 2-column Markdown table (`Timecode / VO Line (~140 wpm)` | `Exact Visual / Camera / Terminal State`). Keep total VO under 420 words.",
        expectedOutput: "Clean ~3-minute A/V script with visual parity on every beat.",
      },
    ],
    practicalExercises: ["Audit an existing 2-minute script and flag every 10-second block that lacks a visual change."],
    completeProject: {
      title: "3-Minute Developer Tool Walkthrough Packet",
      objective: "Produce a full production binder (A/V script, B-roll checklist, capture folder automation) ready to film.",
      deliverables: ["Two-column script", "Grouped capture checklist", "Ingest naming bash script"],
    },
    prerequisitesAndSoftware: ["Camera or OBS Studio", "External mic (48kHz WAV)", "Claude Web/Projects", "FFmpeg"],
    commonMistakes: [
      { mistake: "Over-writing dense prose paragraphs", fix: "Spoken scripts need short sentences at ~140 words/minute; read every draft aloud before shooting." },
    ],
    relatedLearningPathSlug: "master-claude-code",
  },
  {
    slug: "film-production",
    name: "Film Production",
    tagline: "Break down screenplays into scene strips, overhead lighting diagrams, department call sheets, and continuity Bibles.",
    iconName: "Film",
    accentLabel: "Cinema & Previs",
    introduction:
      "Independent filmmakers and pre-vis supervisors can use Claude as an analytical First Assistant Director (1st AD) and script supervisor—parsing fountain/markdown scripts into prop/wardrobe breakdowns, overhead lighting SVGs, day-out-of-days schedules, and strict visual continuity trackers.",
    practicalUseCases: [
      "Turning scene drafts into department-tagged strips (Cast, Props, SFX, VFX, Stunts)",
      "Generating overhead SVG camera-and-lighting floor plans for DP/gaffer review",
      "Auditing costume, prop hand, and time-of-day continuity across nonlinear shoot days",
    ],
    workflowTiers: [
      { level: "beginner", title: "Scene Breakdown & Prop Checklist", summary: "Extract every recurring object and wardrobe cue from a 5-page short film.", deliverable: "Department breakdown CSV." },
      { level: "intermediate", title: "Overhead Lighting Floorplans + Shot Design", summary: "Generate SVG floorplan diagrams specifying key/fill/backlight ratios and lens choices.", deliverable: "Printable SVG overhead blocking pack." },
      { level: "advanced", title: "Cross-Scene Continuity & Call Sheet System", summary: "Cross-check shoot order changes against character injuries, lighting continuity, and sunset windows.", deliverable: "JSON + Markdown shoot-day call sheets." },
    ],
    stepByStepGuide: [
      { step: "1. Format Script cleanly", detail: "Normalize sluglines (`INT./EXT. LOCATION - DAY/NIGHT`) so Claude parses scene boundaries without ambiguity." },
      { step: "2. Run Department Extraction", detail: "Output structured tables per department rather than prose summaries." },
      { step: "3. Draft Blocking SVGs", detail: "Produce crisp top-down camera/key-light diagrams inside Claude Artifacts." },
      { step: "4. Verify Safety & Permits", detail: "Checklist practical hazards, power draw limits, and location releases." },
    ],
    stages: [
      { id: "fp-script", title: "Script Parsing", role: "Extract sluglines, page eights, speaking cast, and practical requirements.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Structured Output", "Projects"], promptFocus: "Preserve exact scene numbering and eighth-of-page counts.", qualityGate: "Zero invented scenes or character lines." },
      { id: "fp-previs", title: "Floorplan & Lens Plot", role: "Generate top-down SVG camera & key-light placement diagrams per beat.", modelRecommendation: "Claude Sonnet (Artifacts)", toolsAndSkills: ["SVG Diagramming", "Storyboards"], promptFocus: "Respect the 180-degree axis and focal length geometry.", qualityGate: "DP verifies practical physical dimensions on location." },
      { id: "fp-schedule", title: "Stripboard & Call Sheet", role: "Group scenes by location and DAY/NIGHT lighting before human AD sign-off.", modelRecommendation: "Claude Haiku / Sonnet", toolsAndSkills: ["CSV / Calendar Export"], promptFocus: "Minimize company moves and actor turnaround violations.", qualityGate: "Human 1st AD validates union turnaround & call times." },
    ],
    architectureSummary: "Screenplay -> Department Breakdown -> SVG Floorplan + Storyboard -> Location-Grouped Stripboard -> On-Set Continuity",
    architectureNodes: [
      { label: "Slugline Script", sublabel: "INT/EXT & 1/8ths" },
      { label: "Dept Breakdown", sublabel: "Cast, Props, Lighting" },
      { label: "SVG Floorplan", sublabel: "Camera & key axis" },
      { label: "Daily Call Sheet", sublabel: "Verified schedule" },
    ],
    demoImage: {
      src: "/images/creative/film-storyboard-demo.jpg",
      alt: "Generated visual demonstration of a 3-panel film production storyboard with lighting vectors",
      caption: "Generated visual demonstration — Film scene storyboard frames with key/rim lighting annotations.",
    },
    toolKeywords: ["story", "film", "design", "svg"],
    skillKeywords: ["story", "design"],
    videoKeywords: ["claude", "thinking", "creative"],
    officialDocs: [
      { label: "Claude Academy: AI Fluency for Creative Work", url: "https://academy.claude.com/courses/ai-fluency-for-creative-work" },
    ],
    examplePrompts: [
      {
        title: "SVG Top-Down Lighting Floorplan",
        level: "intermediate",
        prompt:
          "Generate a crisp top-down SVG lighting diagram (900x520) for an intimate two-person dialogue across a wooden table, showing Camera A/B, 180-degree line, 45-degree diffused Key light, negative fill, and warm rim backlight.",
        expectedOutput: "Readable annotated SVG diagram suitable for DP/gaffer pre-vis packet.",
      },
    ],
    practicalExercises: ["Write a 2-page short scene and generate both a prop/wardrobe CSV and an SVG camera-axis plot."],
    completeProject: {
      title: "5-Minute Narrative Short Pre-Visualization Binder",
      objective: "Assemble complete pre-production paperwork for a two-location short film.",
      deliverables: ["Scene stripboard CSV", "3 SVG camera/lighting plots", "Continuity checklist"],
    },
    prerequisitesAndSoftware: ["Fountain/Markdown screenplay file", "Claude Web Artifacts", "Vector or PDF viewer"],
    commonMistakes: [
      { mistake: "Violating the 180-degree eyeline axis in automated shot lists", fix: "Specify the camera axis vector explicitly in your floorplan prompt and check eye directions." },
    ],
    relatedLearningPathSlug: "master-claude-code",
  },
  {
    slug: "short-form-videos-and-reels",
    name: "Short-Form Videos and Reels",
    tagline: "Design sub-60s 9:16 vertical hooks, safe-zone caption pacing, loop endings, and automated cutdowns.",
    iconName: "Scissors",
    accentLabel: "Vertical 9:16 Reels",
    introduction:
      "Vertical 9:16 shorts succeed or fail in the first 2.5 seconds and often fail silently when platform UI overlays cover text captions. Claude helps compress long workshops into tight narrative micro-arcs, verify syllable pacing, and generate FFmpeg + `.ass` caption burn scripts with strict UI safe-zones.",
    practicalUseCases: [
      "Repurposing 30-minute technical talks into tight 45-second value clips",
      "Generating mobile safe-zone overlays protecting bottom/right UI margins",
      "Building seamless first-sentence to final-sentence loop hooks",
    ],
    workflowTiers: [
      { level: "beginner", title: "3-Beat Hook + Proof + Payoff Script", summary: "Compress a complex tip into <= 110 crisp spoken words.", deliverable: "Timed 45-second vertical script." },
      { level: "intermediate", title: "Safe-Zone Caption Styler", summary: "Export `.ass`/Remotion captions constrained strictly inside central vertical safe boxes.", deliverable: "1080x1920 safe-zone render template." },
      { level: "advanced", title: "Transcript-to-Cutdown Pipeline", summary: "Extract candidate highlight ranges from long workshop transcripts and export FFmpeg clip batches.", deliverable: "Timestamped JSON cutlist + batch trim script." },
    ],
    stepByStepGuide: [
      { step: "1. Enforce 110-Word Ceiling", detail: "45 seconds of punchy delivery leaves zero room for throat-clearing intros." },
      { step: "2. Map Safe-Zone Coordinates", detail: "Keep captions above bottom 360px and left of right 180px on 1080x1920 canvases." },
      { step: "3. Script Visual Cut Every 3 Seconds", detail: "Pair voiceover transitions with zoom reframes, code highlights, or b-roll." },
    ],
    stages: [
      { id: "sf-hook", title: "0–3s Hook Compression", role: "Distill core stakes and visual pattern interrupt immediately.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Copywriting Skill"], promptFocus: "Ban greetings ('Hey guys today...'); start directly at problem tension.", qualityGate: "Verify spoken hook fits inside <= 8 words." },
      { id: "sf-safezone", title: "9:16 Safe-Zone Framing", role: "Validate caption and subject geometry against TikTok/Reels/Shorts HUD masks.", modelRecommendation: "Claude Code + Remotion", toolsAndSkills: ["FFmpeg crop", "Remotion Vertical"], promptFocus: "Center subjects within 1080x1320 core safe area.", qualityGate: "Test frame render with simulated platform UI overlay." },
      { id: "sf-export", title: "Vertical 60fps Master", role: "Normalize peak audio (`-14 LUFS`) and burn crisp high-contrast subtitles.", modelRecommendation: "FFmpeg CLI", toolsAndSkills: ["FFmpeg loudnorm", "libass"], promptFocus: "Ensure captions hit >= 4.5:1 contrast over busy footage.", qualityGate: "Inspect on physical smartphone screen before publishing." },
    ],
    architectureSummary: "Long Transcript / Concept -> 110-Word Hook Micro-Arc -> 9:16 UI Safe-Zone Check -> Remotion/FFmpeg Vertical Export",
    architectureNodes: [
      { label: "Highlight Extract", sublabel: "<= 110 words" },
      { label: "Beat Cadence", sublabel: "Visual shift q3s" },
      { label: "Safe-Zone Overlay", sublabel: "No HUD overlap" },
      { label: "1080x1920 Render", sublabel: "-14 LUFS master" },
    ],
    demoImage: {
      src: "/images/creative/motion-graphics-demo.jpg",
      alt: "Generated visual demonstration of kinetic typography and sequence timing bars",
      caption: "Generated visual demonstration — Timed kinetic caption & visual sequence pacing.",
    },
    toolKeywords: ["video", "remotion", "reel", "social"],
    skillKeywords: ["humanizer", "copywriting"],
    videoKeywords: ["claude", "n8n", "workflow"],
    officialDocs: [
      { label: "FFmpeg Filters Documentation", url: "https://ffmpeg.org/ffmpeg-filters.html" },
    ],
    examplePrompts: [
      {
        title: "Long-to-Short Highlight Extractor",
        level: "intermediate",
        prompt:
          "Given this timestamped transcript, identify 3 self-contained 35–50 second clips. Output exact `{ start_tc, end_tc, first_3s_hook, caption_summary }` JSON without changing speaker words.",
        expectedOutput: "Verifiable timestamp slices grounded strictly in source text.",
      },
    ],
    practicalExercises: ["Write a 40-second vertical script for a technical tip and render a 1080x1920 safe-zone test card."],
    completeProject: {
      title: "Automated Workshop-to-3-Shorts Pipeline",
      objective: "Turn one technical tutorial transcript into 3 trimmed, loudness-normalized vertical clips.",
      deliverables: ["Timestamp extractor prompt", "FFmpeg crop & loudnorm shell script", "Safe-zone Remotion caption template"],
    },
    prerequisitesAndSoftware: ["FFmpeg", "Transcript `.srt` file", "Smartphone preview device"],
    commonMistakes: [
      { mistake: "Placing captions in the bottom 15% of the screen", fix: "Platform descriptions & icons cover bottom 18–22% and right 12% on Reels/Shorts; raise subtitles to lower-third center." },
    ],
    relatedLearningPathSlug: "master-claude-code",
  },
  {
    slug: "image-generation",
    name: "Image Generation",
    tagline: "Engineer structured visual prompt schemas, optical/lighting specs, style bibles, and SVG vector comps.",
    iconName: "Image",
    accentLabel: "Visual Prompt Systems",
    introduction:
      "Consistent imagery comes from separating mutable subject tokens from invariant style, lens, and palette definitions. Claude excels at acting as an art-direction compiler—turning messy adjectives into modular JSON prompt matrices and clean SVG illustrations.",
    practicalUseCases: [
      "Maintaining identical illustration lighting & materials across 12 documentation figures",
      "Generating clean vector technical diagrams directly as editable SVGs",
      "Building aspect-ratio & negative-constraint checklists before batch renders",
    ],
    workflowTiers: [
      { level: "beginner", title: "Structured Prompt Grammar", summary: "Replace vague tags with explicit `[Subject] + [Composition] + [Lighting] + [Material] + [Palette]` schemas.", deliverable: "Reusable art-direction prompt template." },
      { level: "intermediate", title: "Series Style Bible JSON", summary: "Lock immutable lighting/lens tokens while swapping subject variables across a batch.", deliverable: "10-prompt consistent visual series spec." },
      { level: "advanced", title: "Programmatic SVG + Raster Pipeline", summary: "Combine Claude-authored SVGs with image-generation APIs and automated visual QC.", deliverable: "Asset manifest pipeline with alt-text generation." },
    ],
    stepByStepGuide: [
      { step: "1. Define Invariant Palette", detail: "Specify exact hex references and material surface behavior (`matte warm paper`, `brushed anodized aluminum`)." },
      { step: "2. Separate Composition from Subject", detail: "Keep camera angle (`isometric`, `eye-level 50mm`) fixed across series." },
      { step: "3. Enforce Accessibility Alt-Text", detail: "Generate meaningful descriptive alt-text alongside every image prompt." },
    ],
    stages: [
      { id: "ig-bible", title: "Style Bible Lock", role: "Define color tokens, camera focal length, and forbidden artifacts.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Design Tokens", "JSON Schema"], promptFocus: "Explicitly ban visual clichés ('neon cyberpunk', distorted text).", qualityGate: "Confirm palette luminance works on both ivory and charcoal cards." },
      { id: "ig-expand", title: "Prompt Matrix Expansion", role: "Interpolate 5–12 scenes cleanly while locking invariant lighting rules.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Batch Prompts", "Alt-Text Spec"], promptFocus: "Keep composition uncluttered with deliberate negative space.", qualityGate: "Every prompt includes explicit aspect ratio and alt description." },
      { id: "ig-audit", title: "Visual Critique Loop", role: "Use Claude Vision to inspect generated images for typography glitches or off-brand colors.", modelRecommendation: "Claude Multimodal Vision", toolsAndSkills: ["Image Input", "WCAG Audit"], promptFocus: "Inspect crop safety at 16:9 desktop and 4:3 cards.", qualityGate: "Human creative sign-off before committing assets." },
    ],
    architectureSummary: "Brand Tokens -> Invariant Style JSON -> Scene Matrix Generator -> Model / SVG Renderer -> Claude Vision QC",
    architectureNodes: [
      { label: "Brand Palette", sublabel: "Ivory, terracotta, slate" },
      { label: "Prompt Grammar", sublabel: "Modular JSON fields" },
      { label: "Render Engine", sublabel: "Vector SVG / Diffusion" },
      { label: "Vision QC", sublabel: "Contrast & crop audit" },
    ],
    demoImage: {
      src: "/images/creative/graphic-design-demo.jpg",
      alt: "Generated visual demonstration of editorial art direction palette swatches and modular layout frames",
      caption: "Generated visual demonstration — Modular grid swatches & art direction reference.",
    },
    toolKeywords: ["image", "comfyui", "canva", "figma", "design"],
    skillKeywords: ["design", "ascii", "svg"],
    videoKeywords: ["claude", "multimodal", "design"],
    officialDocs: [
      { label: "Anthropic Vision / Multimodal Docs", url: "https://platform.claude.com/docs/en/build-with-claude/overview" },
    ],
    examplePrompts: [
      {
        title: "Art-Direction Prompt Compiler",
        level: "beginner",
        prompt:
          "Build a JSON prompt matrix for 4 architectural software illustrations sharing identical warm daylight, isometric 35mm framing, and palette (#F5F1E8, #D97757, #242321). Include descriptive `altText` for each.",
        expectedOutput: "4 consistent JSON prompt specs with matching camera/light constants.",
      },
    ],
    practicalExercises: ["Turn 3 inconsistent image prompts into a unified JSON style schema sharing fixed lighting tokens."],
    completeProject: {
      title: "Consistent 6-Illustration Technical Series",
      objective: "Design a cohesive art direction Bible + vector/raster showcase with audited alt-text.",
      deliverables: ["Style Bible JSON", "6 prompt specifications", "Accessibility alt-text sheet"],
    },
    prerequisitesAndSoftware: ["Claude Web / API", "Figma or SVG viewer", "Image generator of choice"],
    commonMistakes: [
      { mistake: "Cramming 20 conflicting style buzzwords ('octane render 8k hyperrealistic anime watercolor')", fix: "Use 3–4 physically consistent lens and material descriptors instead." },
    ],
    relatedLearningPathSlug: "master-claude-code",
  },
  {
    slug: "graphic-design",
    name: "Graphic Design",
    tagline: "Design editorial Swiss grids, accessible typographic hierarchies, SVG iconography, and Figma/Canva bridges.",
    iconName: "PenTool",
    accentLabel: "Editorial Systems",
    introduction:
      "Graphic design rewards precision: exact spacing ratios, optical hierarchy, and contrast math. Paired with Figma and Canva Connectors or Claude Web Artifacts, Claude converts design systems into scalable SVG templates, typographic specimen sheets, and WCAG-verified color pairings.",
    practicalUseCases: [
      "Drafting publication-grade conference posters & magazine spreads in SVG/HTML",
      "Auditing foreground/background WCAG AA & AAA contrast ratios mathematically",
      "Syncing design tokens seamlessly between Figma variables and Tailwind CSS",
    ],
    workflowTiers: [
      { level: "beginner", title: "Typographic Specimen & Palette Audit", summary: "Compute relative contrast across surface tokens and generate clean pairing sheets.", deliverable: "WCAG-audited CSS token palette." },
      { level: "intermediate", title: "Modular Print & Social SVG Grid", summary: "Generate 12-column baseline grid layouts directly into Figma/Illustrator-ready SVG.", deliverable: "Editable `.svg` poster template pack." },
      { level: "advanced", title: "Figma/Canva Connector Automation", summary: "Bridge live workspace frames via MCP/Connectors to review hierarchy and export responsive variants.", deliverable: "Multi-size campaign kit + automated token lint." },
    ],
    stepByStepGuide: [
      { step: "1. Establish Type Ratio", detail: "Pick one serif editorial face and one grotesque sans with explicit 1.25x or 1.333x modular scale." },
      { step: "2. Run Luminance Math", detail: "Verify every body text / button pair exceeds 4.5:1 contrast before styling." },
      { step: "3. Generate Grid SVG", detail: "Build layouts around explicit viewBox coordinates so exports scale cleanly." },
    ],
    stages: [
      { id: "gd-grid", title: "Grid & Scale Spec", role: "Lock column gutter ratios, baseline grid multiples (8px), and font scale.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["frontend-design", "Figma Connector"], promptFocus: "Prioritize whitespace ratio >= 35% to preserve editorial clarity.", qualityGate: "Zero text sizes below 12px on readable body copy." },
      { id: "gd-vector", title: "Vector & Token Build", role: "Author crisp multi-layer SVG artboards and W3C design token JSON.", modelRecommendation: "Claude Code / Artifacts", toolsAndSkills: ["SVG Artboards", "Canva Connector"], promptFocus: "Use semantic token names (`surface`, `ink`, `accent`) rather than raw hex copies.", qualityGate: "Contrast verification script confirms all pairs >= 4.5:1." },
    ],
    architectureSummary: "Editorial Grid Spec -> W3C Design Tokens -> Parametric SVG Artboards -> WCAG Luminance Verification -> Figma / Print PDF",
    architectureNodes: [
      { label: "Modular Scale", sublabel: "8px grid & type ratio" },
      { label: "WCAG Audit", sublabel: ">= 4.5:1 contrast" },
      { label: "SVG Artboards", sublabel: "Grouped vector layers" },
      { label: "Design Delivery", sublabel: "Figma / Print PDF" },
    ],
    demoImage: {
      src: "/images/creative/graphic-design-demo.jpg",
      alt: "Generated visual demonstration of an editorial poster grid system and warm terracotta palette swatches",
      caption: "Generated visual demonstration — Editorial poster grid & accessible palette specimen.",
    },
    toolKeywords: ["figma", "canva", "design", "frontend"],
    skillKeywords: ["design", "claude-design", "popular-web-designs"],
    videoKeywords: ["claude", "design", "ui"],
    officialDocs: [
      { label: "Claude Marketplace: Figma & Canva Connectors", url: "https://claude.com/marketplace" },
      { label: "W3C WCAG 2.2 Contrast Guidelines", url: "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html" },
    ],
    examplePrompts: [
      {
        title: "Accessible Editorial Specimen Generator",
        level: "beginner",
        prompt:
          "Design an 800x1000 editorial poster SVG using a 12-column grid, 40px outer margins, Newsreader headlines, and Inter body text. Verify dark-on-light contrast ratios in comments.",
        expectedOutput: "Clean layered `.svg` ready to drop into Figma or browser.",
      },
    ],
    practicalExercises: ["Convert your current project palette into Light + Dark CSS tokens where muted labels stay >= 4.5:1."],
    completeProject: {
      title: "Multi-Format Editorial Event Brand Kit",
      objective: "Produce a poster SVG, web social cards, and synced CSS design tokens from one unified grid.",
      deliverables: ["Design token JSON", "Print poster SVG", "WCAG contrast test script"],
    },
    prerequisitesAndSoftware: ["Figma or Canva", "Browser SVG inspector", "Claude Connectors (optional)"],
    commonMistakes: [
      { mistake: "Using subtle gray secondary text (#888) on beige (#F5F1E8)", fix: "Compute luminance explicitly; switch to darker muted ink (#635F59) to hit >= 4.5:1 WCAG AA." },
    ],
    relatedLearningPathSlug: "master-claude-code",
  },
  {
    slug: "3d-modelling-and-animation",
    name: "3D Modelling and Animation",
    tagline: "Author procedural Blender Python (`bpy`) scenes, PBR shader graphs, lighting rigs, and camera splines.",
    iconName: "Box",
    accentLabel: "Procedural 3D",
    introduction:
      "3D scenes have verbose APIs that map naturally to Claude's Python reasoning. Rather than clicking hundreds of modifier menus for repetitive architectural grids or kinetic product turntables, Claude generates clean Blender `bpy` scripts, node-based Cycles/EEVEE materials, and GLTF validation helpers.",
    practicalUseCases: [
      "Procedural architectural louvers, acoustic panels, and modular exhibition booths via `bpy`",
      "Setting up repeatable 3-point studio lighting + camera turntable rigs",
      "Automating polycount & texture-size audits before exporting GLTF/USDZ for web",
    ],
    workflowTiers: [
      { level: "beginner", title: "Studio Product Turntable Rig", summary: "Run a single idempotent `bpy` script building backdrop cyclorama, softboxes, and smooth 360-degree camera.", deliverable: "Clean `.blend` studio starter scene." },
      { level: "intermediate", title: "Procedural Shader & Geometry Modifier Stack", summary: "Construct PBR brushed-metal and terracotta-ceramic material node trees from Python.", deliverable: "Reusable material library script." },
      { level: "advanced", title: "Headless Farm Render & GLTF Export", summary: "Parameterize product variants via JSON input to `blender -b -P build.py`.", deliverable: "Automated WebGL/GLTF + still render pipeline." },
    ],
    stepByStepGuide: [
      { step: "1. Use Blender 4.x API Explicitly", detail: "Pin `Principled BSDF` socket names to Blender 4.x (`Coat Weight`, `Specular IOR Level`) so scripts don't crash on deprecated 3.x names." },
      { step: "2. Idempotent Scene Reset", detail: "Clear default cube/lights safely at the top of generated `bpy` scripts." },
      { step: "3. Test Headless Fast EEVEE Preview First", detail: "Verify framing at 64 samples before launching heavy Cycles path-tracing." },
    ],
    stages: [
      { id: "3d-geo", title: "Procedural Geometry (`bpy`)", role: "Generate clean bmesh primitives, array modifiers, and bevel weights.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Blender Python API", "bmesh"], promptFocus: "Enforce clean normals, quads where subdividing, and real-world meters.", qualityGate: "Run `blender -b --python scene.py` cleanly with exit code 0." },
      { id: "3d-shade", title: "PBR Shaders & Studio Light", role: "Construct Principled BSDF node trees and HDRI/Area key lighting.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Cycles / EEVEE", "Color Management AgX"], promptFocus: "Pair AgX tone mapping with subtle roughness variations.", qualityGate: "Inspect test render histogram for clipped highlights." },
      { id: "3d-export", title: "Render & GLTF Package", role: "Bake keyframes or export compressed `.glb` with verified bounding dimensions.", modelRecommendation: "CLI Headless", toolsAndSkills: ["Draco GLTF", "FFmpeg frames-to-MP4"], promptFocus: "Clamp texture dimensions (`<= 2048px`) for web exports.", qualityGate: "Verify GLTF triangle budget & smooth frame curve." },
    ],
    architectureSummary: "Dimension Spec JSON -> Idempotent `bpy` Scene Script -> PBR Node Tree + AgX Rig -> Headless Cycles/EEVEE / `.glb`",
    architectureNodes: [
      { label: "Metric Dimensions", sublabel: "Meters & Blender 4.x" },
      { label: "`bpy` Script", sublabel: "Geometry & modifiers" },
      { label: "Shader & Light", sublabel: "Principled + AgX" },
      { label: "Batch Output", sublabel: "EXR / MP4 / GLB" },
    ],
    demoImage: {
      src: "/images/creative/3d-workflow-demo.jpg",
      alt: "Generated visual demonstration of a 3D wireframe geometry transitioning to a shaded warm terracotta sculpture render",
      caption: "Generated visual demonstration — Wireframe-to-PBR studio shader progression.",
    },
    toolKeywords: ["3d", "blender", "blender-mcp", "three", "webgl", "mesh"],
    skillKeywords: ["3d", "blender", "design"],
    videoKeywords: ["blender", "3d", "mcp", "claude"],
    officialDocs: [
      { label: "Blender Python (`bpy`) API Reference", url: "https://docs.blender.org/api/current/" },
    ],
    examplePrompts: [
      {
        title: "Idempotent Blender 4.x Studio Rig Script",
        level: "intermediate",
        prompt:
          "Write an idempotent Blender 4.2 `bpy` script that clears existing mesh objects, creates a curved matte ivory studio sweep, adds a brushed terracotta ceramic Principled BSDF (`Roughness=0.28`), sets AgX view transform, and places a warm key + cool fill Area light.",
        expectedOutput: "Executable Python `.py` script runnable via `blender -b -P setup_studio.py`.",
      },
    ],
    practicalExercises: ["Run a Blender Python script headless via terminal (`blender -b -P`) to render a 640x360 clay preview PNG."],
    completeProject: {
      title: "Procedural Product Showcase Turntable Generator",
      objective: "Import any `.glb` asset into an automated studio rig and render a 5-second turntable.",
      deliverables: ["Configurable `bpy` studio loader", "Material override module", "360-frame turntable render script"],
    },
    prerequisitesAndSoftware: ["Blender 4.2+", "Python basics", "FFmpeg"],
    commonMistakes: [
      { mistake: "Deprecated Blender 3.x node socket names crashing Blender 4.x", fix: "Specify your exact installed Blender version in the system prompt (e.g., `Subsurface Weight`, not `Subsurface`)." },
    ],
    relatedLearningPathSlug: "master-claude-code",
  },
  {
    slug: "audio-production",
    name: "Audio Production",
    tagline: "Design podcast/voiceover engineering chains, FFmpeg EBU R128 loudness normalization, and automated multitrack logs.",
    iconName: "Mic",
    accentLabel: "Broadcast Audio",
    introduction:
      "Crisp spoken audio elevates every video and course module. Claude pairs audio-engineering DSP reasoning with deterministic FFmpeg, SoX, and Reaper scripting to build repeatable high-pass, de-ess, compression, noise-gate, and `-16 LUFS` / `-14 LUFS` loudness normalization pipelines.",
    practicalUseCases: [
      "Single-command FFmpeg mastering filtergraphs for podcasts & tutorial voiceovers",
      "Parsing transcript timestamps to automatically strip awkward filler silences smoothly",
      "Writing acoustic room-treatment & mic-gain staging checklists for creators",
    ],
    workflowTiers: [
      { level: "beginner", title: "Broadcast Voice Mastering Script", summary: "Apply high-pass (`85 Hz`), gentle compression, and two-pass `-16 LUFS` normalization safely.", deliverable: "Tested FFmpeg voice mastering shell script." },
      { level: "intermediate", title: "Multitrack Podcast Ducking Chain", summary: "Generate sidechain filter_complex graphs automatically lowering intro/outro beds under speech.", deliverable: "Multi-input FFmpeg `sidechaincompress` pipeline." },
      { level: "advanced", title: "Automated QA & True-Peak Reporter", summary: "Audit batches of exported stems for `-1.0 dBTP` ceiling compliance and silence anomalies.", deliverable: "Python + FFmpeg JSON loudness audit CLI." },
    ],
    stepByStepGuide: [
      { step: "1. Capture Clean Source First", detail: "DSP cannot rescue severe room reverb or digital clipping; record at -12 dBFS peaks." },
      { step: "2. Order Filtergraph Properly", detail: "High-pass -> Noise Reduction -> EQ -> Compression -> Limiting -> Two-pass `loudnorm`." },
      { step: "3. Measure Actual LUFS Output", detail: "Run `ebur128` stats after processing to confirm true peak <= -1.0 dBTP." },
    ],
    stages: [
      { id: "ap-gain", title: "Cleanup & High-Pass", role: "Remove sub-80Hz HVAC rumble and DC offset cleanly.", modelRecommendation: "Deterministic DSP", toolsAndSkills: ["FFmpeg highpass", "adeclick"], promptFocus: "Never apply overly aggressive noise gates that chop soft consonant endings.", qualityGate: "Audition breath tails manually to ensure zero pumping." },
      { id: "ap-dyn", title: "EQ, Compression & Sidechain", role: "Even out dynamic vocal swings and smoothly duck background music stems.", modelRecommendation: "Claude Code + FFmpeg", toolsAndSkills: ["acompressor", "sidechaincompress"], promptFocus: "Keep ratio gentle (2.5:1 to 3.5:1) for natural educational narration.", qualityGate: "Verify stereo compatibility in mono folddown." },
      { id: "ap-norm", title: "Two-Pass Loudness Master", role: "Measure integrated loudness first, then apply exact gain offset without distortion.", modelRecommendation: "FFmpeg `loudnorm`", toolsAndSkills: ["EBU R128", "BWF WAV + AAC"], promptFocus: "Target `-16 LUFS` (podcast/stereo) or `-14 LUFS` (YouTube/web).", qualityGate: "Measured True Peak <= -1.0 dBTP across full program." },
    ],
    architectureSummary: "48kHz Raw Mic WAV -> High-Pass (`85Hz`) -> Gentle Compressor -> Pass 1 `loudnorm` Analysis -> Pass 2 Linear Normalize",
    architectureNodes: [
      { label: "48kHz / 24-bit", sublabel: "Clean headroom raw" },
      { label: "HPF + Gentle Comp", sublabel: "85Hz cut, 3:1 ratio" },
      { label: "Sidechain Bed", sublabel: "Auto ducking -12dB" },
      { label: "2-Pass LUFS", sublabel: "-16 LUFS / -1dBTP" },
    ],
    toolKeywords: ["audio", "songsee", "audiocraft", "ffmpeg"],
    skillKeywords: ["songsee", "audiocraft", "audio"],
    videoKeywords: ["claude", "workflow", "automation"],
    officialDocs: [
      { label: "FFmpeg Audio Filters & Loudnorm Spec", url: "https://ffmpeg.org/ffmpeg-filters.html#loudnorm" },
    ],
    examplePrompts: [
      {
        title: "Two-Pass FFmpeg Podcast Loudnorm Script",
        level: "intermediate",
        prompt:
          "Write a portable bash/Python script using two-pass FFmpeg `loudnorm` (`I=-16:TP=-1.0:LRA=11`) after a `highpass=f=85` and subtle `acompressor=threshold=-20dB:ratio=3`. Parse pass-1 JSON automatically for pass-2 linear scaling.",
        expectedOutput: "Working automation script verifying true-peak and integrated LUFS cleanly.",
      },
    ],
    practicalExercises: ["Run FFmpeg `ebur128` measurement on a vocal recording before and after normalization."],
    completeProject: {
      title: "Zero-Touch Course Narration Mastering CLI",
      objective: "Batch-process raw narration tracks into uniform, broadcast-compliant lessons.",
      deliverables: ["Two-pass `loudnorm` Python runner", "Automatic intro music sidechain ducker", "LUFS CSV compliance log"],
    },
    prerequisitesAndSoftware: ["FFmpeg 6+", "48 kHz WAV audio files", "Studio headphones"],
    commonMistakes: [
      { mistake: "Using single-pass FFmpeg `loudnorm` for final files", fix: "Single-pass triggers dynamic gain pumping; always parse pass-1 JSON stats into pass-2 `linear=true`." },
    ],
    relatedLearningPathSlug: "master-claude-code",
  },
  {
    slug: "music-production",
    name: "Music Production",
    tagline: "Compose MIDI chord progressions, algorithmic rhythms, DAW stem templates, and Web Audio synthesis prototypes.",
    iconName: "Music",
    accentLabel: "MIDI & Composition",
    introduction:
      "While Claude is a text/code model rather than a digital audio workstation, it understands music theory, voice leading, polychords, polyrhythms, and MIDI/MusicXML formats deeply. Builders can use Claude to generate multi-track `.mid` files via Python `mido`/`music21`, design Kontakt/Ableton routing docs, or synthesize interactive Web Audio API instruments.",
    practicalUseCases: [
      "Generating royalty-free ambient stems and harmonic MIDI foundations cleanly from harmonic specs",
      "Transforming chord charts into voice-led 4-part piano/pad MIDI arrangements",
      "Prototyping custom browser synthesizers with AudioWorklet / Web Audio API",
    ],
    workflowTiers: [
      { level: "beginner", title: "Harmonic Progression -> Standard MIDI File", summary: "Turn scale/tempo/mood goals into editable multi-track `.mid` chords + basslines.", deliverable: "Importable `.mid` file with clean bar quantization." },
      { level: "intermediate", title: "Generative Euclidean Rhythm & Arpeggio Script", summary: "Parameterize swing, humanization velocity jitter, and counter-melodies in Python.", deliverable: "Seeded MIDI generator script." },
      { level: "advanced", title: "Browser Web Audio Synth + Stem Export", summary: "Build an interactive polyphonic FM/subtractive synth in React + Web Audio.", deliverable: "Interactive Web Audio instrument + MIDI bridge." },
    ],
    stepByStepGuide: [
      { step: "1. Lock Key, Mode, BPM & Meter", detail: "Specify `D Dorian, 92 BPM, 4/4, 16 bars` cleanly upfront." },
      { step: "2. Separate Voice Registers", detail: "Keep bass below C3, chords between C3–E4, and lead motifs above E4 so DAW instruments don't clash." },
      { step: "3. Add Subtle Velocity Humanization", detail: "Randomize MIDI velocity slightly (`±8`) around downbeat accents for lifelike feel." },
    ],
    stages: [
      { id: "mp-theory", title: "Harmonic & Section Map", role: "Design Intro, Verse, Lift, and Resolve bars with clear tension/release intervals.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Music Theory Spec", "JSON Arrangement"], promptFocus: "Prevent muddy low-end chord voicings below C3.", qualityGate: "Inspect voice leading distances across chord transitions." },
      { id: "mp-midi", title: "Python `mido` / Web Audio Synth", role: "Synthesize standard MIDI tracks (Channels 1–4) or real-time browser oscillators.", modelRecommendation: "Claude Code + Python", toolsAndSkills: ["mido", "music21", "Web Audio API"], promptFocus: "Verify PPQ ticks-per-beat math so notes close cleanly without stuck sustain.", qualityGate: "Ensure every `note_on` has a matching `note_off` within bar bounds." },
      { id: "mp-daw", title: "DAW Mix & Stem Bounce", role: "Load MIDI into virtual instruments cleanly, carve EQ pockets, and export stem groups.", modelRecommendation: "Ableton / Logic / Reaper", toolsAndSkills: ["DAW Routing", "FFmpeg Stems"], promptFocus: "Leave `-6 dB` headroom on pre-master bus.", qualityGate: "Verify zero clipping across Drum, Bass, Harmony, Lead stems." },
    ],
    architectureSummary: "BPM/Key Spec -> Voice-Led Chord/Motif JSON -> `mido` Multi-Track `.mid` -> DAW Virtual Instruments -> Headroom-Safe Stems",
    architectureNodes: [
      { label: "Key & BPM Grid", sublabel: "Mode & section bars" },
      { label: "Voice Leading", sublabel: "Register separation" },
      { label: "MIDI Compiler", sublabel: "Python `mido` tracks" },
      { label: "DAW Stem Mix", sublabel: "-6dB bus headroom" },
    ],
    toolKeywords: ["audio", "songsee", "audiocraft", "music"],
    skillKeywords: ["songsee", "audiocraft"],
    videoKeywords: ["claude", "code", "workflow"],
    officialDocs: [
      { label: "Web Audio API MDN Reference", url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API" },
      { label: "Mido Python MIDI Library Docs", url: "https://mido.readthedocs.io/" },
    ],
    examplePrompts: [
      {
        title: "Voice-Led MIDI Arrangement Compiler",
        level: "intermediate",
        prompt:
          "Write a Python `mido` script at 94 BPM in F# minor generating a 16-bar ambient underscore (`Track 1`: root bass on octaves 1-2, `Track 2`: warm 4-note pad voicings avoiding parallel fifths, `Track 3`: sparse pentatonic motif with humanized velocities).",
        expectedOutput: "Runnable `.py` script saving `underscore_94bpm_fsharp.mid` cleanly.",
      },
    ],
    practicalExercises: ["Generate a 4-bar chord progression in Python `mido` and inspect its MIDI pitch histogram."],
    completeProject: {
      title: "Interactive Podcast Underscore Stem Builder",
      objective: "Compose three mood-matched loopable MIDI packs exported alongside clean stem mixing notes.",
      deliverables: ["Parameterized `mido` composer", "3 loopable `.mid` packs", "DAW EQ separation sheet"],
    },
    prerequisitesAndSoftware: ["Python 3.12+ with `mido`", "Any DAW (Reaper, Ableton, Logic, GarageBand)"],
    commonMistakes: [
      { mistake: "Missing `note_off` events creating infinite drones inside DAWs", fix: "Enforce explicit delta-time closure helpers in every MIDI script before writing files." },
    ],
    relatedLearningPathSlug: "master-claude-code",
  },
  {
    slug: "sound-design",
    name: "Sound Design",
    tagline: "Create frame-accurate Foley spotting sheets, layered SFX synthesis recipes, and spatial acoustic matrices.",
    iconName: "Radio",
    accentLabel: "Foley & Spatial Audio",
    introduction:
      "Great sound design turns flat screen captures and cinema into tactile worlds. Claude assists sound designers by parsing edit EDLs into frame-accurate SFX spotting sheets, designing multi-layer sound recipes (Transient + Body + Tail), and scripting procedural Web Audio / Python DSP textures.",
    practicalUseCases: [
      "Converting a video storyboard or cutdown into an itemized UI/Foley spotting spreadsheet",
      "Designing distinct non-fatiguing UI micro-interaction sound systems in Web Audio/WAV",
      "Matching acoustic space convolution specs (IR decay, pre-delay) across scene changes",
    ],
    workflowTiers: [
      { level: "beginner", title: "Frame-Accurate Spotting Sheet", summary: "Audit silent motion graphics cuts to catalog every transition, UI click, and room tone cue.", deliverable: "Timestamped CSV spotting sheet." },
      { level: "intermediate", title: "3-Layer Sound Recipe Library", summary: "Combine Transient + Mid Body + Room Tail cues into cohesive SFX design cards.", deliverable: "Categorized Foley/SFX design library." },
      { level: "advanced", title: "Procedural DSP SFX Synthesizer", summary: "Synthesize organic clicks, swooshes, and sub-impacts directly with Python `scipy`/`numpy` WAV output.", deliverable: "Deterministic WAV pack generator." },
    ],
    stepByStepGuide: [
      { step: "1. Watch Picture Muted First", detail: "Spot visual energy shifts honestly before picking libraries." },
      { step: "2. Layer Contrasting Frequencies", detail: "Pair bright attack transients with controlled low-mid weight instead of one noisy sample." },
      { step: "3. Anchor with Room Tone", detail: "Keep subtle continuous ambience beds underneath cuts so transitions don't pump awkwardly." },
    ],
    stages: [
      { id: "sd-spot", title: "Spotting & Categories", role: "Classify cues cleanly: Room Tone, Foley, Hard SFX, UI/Motion, Sweeteners.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Timecode CSV", "EDL Parser"], promptFocus: "Tie every sound cue strictly to visible motion or emotional subtext.", qualityGate: "Verify zero muddiness between SFX layers and spoken dialogue (1–4 kHz notch)." },
      { id: "sd-synth", title: "Layering & DSP Recipes", role: "Script procedural impacts/sweeps or assemble pitch-shifted library stems.", modelRecommendation: "Claude Code + DSP", toolsAndSkills: ["NumPy WAV", "FFmpeg Filter", "Web Audio"], promptFocus: "Apply subtle pitch/filter variations (`±3%`) across repeated UI sounds.", qualityGate: "Audit headphone vs small laptop speaker translation." },
    ],
    architectureSummary: "Muted Picture Cut -> Spotting Timecode CSV -> 3-Layer SFX Recipe / DSP Synth -> Dialogue Pocket EQ -> Ambience Glue",
    architectureNodes: [
      { label: "Picture Audit", sublabel: "Visual cues & motion" },
      { label: "Spotting Sheet", sublabel: "Foley, UI, Room Tone" },
      { label: "3-Layer Recipe", sublabel: "Attack + Body + Tail" },
      { label: "Dialogue Pocket", sublabel: "1–4kHz clarity space" },
    ],
    toolKeywords: ["audio", "sound", "dsp", "ffmpeg"],
    skillKeywords: ["audiocraft", "audio"],
    videoKeywords: ["claude", "workflow", "design"],
    officialDocs: [
      { label: "FFmpeg Audio Synth (`anoisesrc`, `aevalsrc`)", url: "https://ffmpeg.org/ffmpeg-filters.html" },
    ],
    examplePrompts: [
      {
        title: "3-Layer UI & Motion SFX Synthesizer Script",
        level: "intermediate",
        prompt:
          "Write a standalone Python script (`numpy` + `wave`) generating 5 crisp editorial UI transition sounds (`soft_whoosh.wav`, `tactile_snap.wav`, `verified_chime.wav`) at 48kHz/24-bit with exponential envelope decay and zero DC clicks.",
        expectedOutput: "Deterministic Python DSP synthesis script writing clean click-free WAV files.",
      },
    ],
    practicalExercises: ["Turn a silent 20-second screen recording into a 12-cue SFX spotting CSV."],
    completeProject: {
      title: "Cohesive Brand UI Micro-Sound Kit",
      objective: "Synthesize and document 8 tactile sound cues matching subtle motion transitions.",
      deliverables: ["Spotting taxonomy spec", "Python WAV synthesizer script", "Gain-staged mix guidelines"],
    },
    prerequisitesAndSoftware: ["Python `numpy` + `wave`", "FFmpeg", "Studio headphones"],
    commonMistakes: [
      { mistake: "Hard-cutting synthesized WAV waveforms mid-cycle causing digital clicks", fix: "Always apply >= 5ms attack and release fades reaching zero crossing cleanly." },
    ],
    relatedLearningPathSlug: "master-claude-code",
  },
  {
    slug: "video-editing",
    name: "Video Editing",
    tagline: "Automate transcript-driven rough cuts, DaVinci/Premiere XML assemblies, J/L cuts, and chapter markers.",
    iconName: "SlidersHorizontal",
    accentLabel: "Post-Production",
    introduction:
      "Editors spend up to half their timeline hours scrubbing transcripts for dead air and matching B-roll markers. Claude integrates cleanly with `.srt`, `.edl`, and OpenTimelineIO/FCPXML workflows—flagging retakes, generating chapter JSONs, trimming silences automatically via FFmpeg, and drafting clean XML timelines.",
    practicalUseCases: [
      "Converting whisper/interview transcripts into clean paper-edits keeping only strongest takes",
      "Scripting silence detection (`silencedetect`) + lossless jump-cut trim automation",
      "Generating YouTube chapter markers & B-roll insert marker XMLs automatically",
    ],
    workflowTiers: [
      { level: "beginner", title: "Transcript Paper Edit & Chapter Pack", summary: "Turn messy raw takes into clean keep-range timecodes and accurate chapters.", deliverable: "Clean paper-edit markdown + chapter timestamps." },
      { level: "intermediate", title: "FFmpeg Silence Trim & J/L Audio Assist", summary: "Detect > 0.8s pauses deterministically and apply padded pre/post roll cuts.", deliverable: "Automated pre-cut Python script." },
      { level: "advanced", title: "OpenTimelineIO / FCPXML Assembly", summary: "Output multi-track NLE XML placing A-cam on V1 and synced callout graphics on V2.", deliverable: "Directly importable `.fcpxml` / `.otio` timeline." },
    ],
    stepByStepGuide: [
      { step: "1. Never Modify Originals In Place", detail: "Generate edit decisions cleanly against non-destructive proxy/XML references." },
      { step: "2. Pad Every Silence Trim", detail: "Keep 120ms breathing tails before/after cuts so speech never sounds robotic." },
      { step: "3. Layer J-Cuts (Audio Leads Picture)", detail: "Start next sentence audio 8–12 frames before cutting video for natural visual continuity." },
    ],
    stages: [
      { id: "ve-paper", title: "Paper Edit & Take Selection", role: "Evaluate multiple spoken takes cleanly from transcript and lock storyline sequence.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["OpenTimelineIO", "SRT / VTT"], promptFocus: "Preserve exact speaker phrasing and verified start/end timecodes.", qualityGate: "Confirm chosen timecode intervals are monotonically ordered with zero gaps." },
      { id: "ve-xml", title: "NLE XML / Silence Cut Prep", role: "Compile keep-segments or `fcpxml` tracks ready for DaVinci Resolve or Premiere Pro.", modelRecommendation: "Claude Code + Python", toolsAndSkills: ["FFmpeg silencedetect", "FCPXML"], promptFocus: "Keep frame rates (`24 / 29.97 / 60`) exact across timeline and source clips.", qualityGate: "Validate XML against frame boundaries cleanly before NLE import." },
    ],
    architectureSummary: "Raw Transcript + `silencedetect` -> Paper Edit Keep-Ranges -> Padded Cut Script / FCPXML -> NLE Color & Audio Polish",
    architectureNodes: [
      { label: "Raw Takes + SRT", sublabel: "Transcript + RMS peaks" },
      { label: "Paper Edit", sublabel: "Best take narrative arc" },
      { label: "FCPXML / OTIO", sublabel: "Track V1/V2 & markers" },
      { label: "NLE Final Polish", sublabel: "J-cuts, LUTs & stems" },
    ],
    toolKeywords: ["video", "ffmpeg", "timeline", "youtube"],
    skillKeywords: ["video", "github-pr-workflow"],
    videoKeywords: ["claude", "workflow", "debug"],
    officialDocs: [
      { label: "OpenTimelineIO Official Documentation", url: "https://opentimelineio.readthedocs.io/" },
      { label: "FFmpeg silencedetect Filter", url: "https://ffmpeg.org/ffmpeg-filters.html#silencedetect" },
    ],
    examplePrompts: [
      {
        title: "Padded FFmpeg Silence & Retake Trimmer",
        level: "intermediate",
        prompt:
          "Write a Python helper running `ffmpeg -af silencedetect=n=-35dB:d=0.75`, inverting silent spans into speech segments with 120ms padding, and emitting an `.edl` or `concat` filter script without re-encoding originals unnecessarily.",
        expectedOutput: "Non-destructive EDL/FFmpeg trim pipeline script cleanly handling edge pads.",
      },
    ],
    practicalExercises: ["Run FFmpeg `silencedetect` on a tutorial clip and review the padded speech intervals."],
    completeProject: {
      title: "Transcript-to-NLE Rough Cut Generator",
      objective: "Turn a raw screen recording + transcript into an importable rough-cut marker/clip XML.",
      deliverables: ["Paper edit selector prompt", "Silence detection helper", "NLE marker CSV generator"],
    },
    prerequisitesAndSoftware: ["DaVinci Resolve / Premiere / Kdenlive", "FFmpeg", "Python 3.12+"],
    commonMistakes: [
      { mistake: "Zero-padding breath cuts creating jarring robotic jump cuts", fix: "Retain 100–150ms natural room/breath decay around speech transitions and cut cleanly on motion." },
    ],
    relatedLearningPathSlug: "master-claude-code",
  },
  {
    slug: "creative-automation",
    name: "Creative Automation",
    tagline: "Wire n8n webhooks, Canva/Figma connectors, batch render queues, and asset verification agents.",
    iconName: "Workflow",
    accentLabel: "Batch Asset Ops",
    introduction:
      "Creative teams rarely ship just one asset—campaigns require dozens of localized aspect ratios, metadata variants, alt-texts, and QA passes. Creative automation combines Claude structured outputs, n8n event triggers, Figma/Canva connectors, and headless Remotion/FFmpeg workers with human approval gates.",
    practicalUseCases: [
      "Generating multi-aspect thumbnail, social card, and audio teaser variants from one release record",
      "Enforcing automated contrast, safe-zone, and license provenance audits before campaign launch",
      "Routing creative asset approvals cleanly through Slack / GitHub / n8n queues",
    ],
    workflowTiers: [
      { level: "beginner", title: "Parameterized Template Batcher", summary: "Feed a 10-row CSV into a single Remotion or Pillow/SVG generator script.", deliverable: "10 consistent localized social graphics." },
      { level: "intermediate", title: "n8n Creative Asset Orchestrator", summary: "Trigger asset metadata drafting + thumbnail cropping from Notion/Airtable updates.", deliverable: "Verified n8n JSON workflow blueprint." },
      { level: "advanced", title: "Idempotent Media Worker w/ Vision QA", summary: "Redis-backed render worker auditing text overlap and contrast via multimodal inspection before publishing.", deliverable: "End-to-end production creative queue." },
    ],
    stepByStepGuide: [
      { step: "1. Enforce Strict Schema Validation", detail: "Validate every campaign row (max headline length, URL safety, required alt text) with Zod before rendering." },
      { step: "2. Deduplicate via Content Hash", detail: "Never re-render untouched variants when only one campaign entry changed." },
      { step: "3. Keep Human Review Final", detail: "Auto-queue flagged low-contrast or cropped outputs to human reviewers rather than publishing live." },
    ],
    stages: [
      { id: "ca-trigger", title: "Webhook / CMS Trigger", role: "Ingest approved release notes or campaign specs via signed webhooks.", modelRecommendation: "Deterministic Host", toolsAndSkills: ["n8n", "HMAC Verification", "Notion Connector"], promptFocus: "Validate payload schemas cleanly before spending inference or render cycles.", qualityGate: "Reject unauthenticated or malformed triggers at boundary." },
      { id: "ca-enrich", title: "Variant Copy & Alt-Text Gen", role: "Claude Haiku/Sonnet drafts size-constrained headlines, captions, and accessibility descriptions.", modelRecommendation: "Claude Haiku (fast/cheap)", toolsAndSkills: ["Structured Outputs", "Prompt Caching"], promptFocus: "Cap output character lengths cleanly per slot.", qualityGate: "Character length assertions fail fast if headlines overflow template bounds." },
      { id: "ca-render", title: "Headless Batch & Human Gate", role: "Render SVG/PNG/MP4 bundles idempotently and stage them in a human approval review queue.", modelRecommendation: "FFmpeg / Remotion Worker", toolsAndSkills: ["Redis Queue", "Vision QA", "Human Review"], promptFocus: "Hash input specs so identical assets reuse prior builds cleanly.", qualityGate: "Mandatory human sign-off before external CDN publication." },
    ],
    architectureSummary: "CMS Release Event -> Schema Validation -> Claude Haiku Copy Variants -> Idempotent Render Worker -> Human Review Queue",
    architectureNodes: [
      { label: "Campaign Spec", sublabel: "JSON / Airtable / CMS" },
      { label: "Claude Haiku Batch", sublabel: "Strict char budgets" },
      { label: "Media Worker", sublabel: "Remotion / SVG / FFmpeg" },
      { label: "Human Gate", sublabel: "QA before publish" },
    ],
    toolKeywords: ["n8n", "canva", "figma", "automation", "airtable"],
    skillKeywords: ["n8n", "airtable", "notion"],
    videoKeywords: ["n8n", "skill", "automation"],
    officialDocs: [
      { label: "n8n Official Documentation", url: "https://docs.n8n.io/" },
      { label: "Anthropic Structured Outputs Guide", url: "https://platform.claude.com/docs/en/build-with-claude/structured-outputs" },
    ],
    examplePrompts: [
      {
        title: "Campaign Asset Validator & Batch Manifest",
        level: "intermediate",
        prompt:
          "Design a Pydantic schema and batch manifest generator validating `headline (<= 48 chars)`, `aspectRatio ('16:9'|'1:1'|'9:16')`, `altText (>= 20 chars)`, and `theme ('light'|'dark')` before dispatching Remotion CLI renders.",
        expectedOutput: "Validated Python CLI runner emitting deterministic render hash keys.",
      },
    ],
    practicalExercises: ["Build a Zod schema that rejects headlines over 45 chars before generating an SVG card."],
    completeProject: {
      title: "Multi-Format Documentation Asset Pipeline",
      objective: "Automate dark & light preview card generation for every tutorial entry in a repository.",
      deliverables: ["Zod asset manifest validator", "Light/Dark SVG renderer", "Idempotent content-hash cache"],
    },
    prerequisitesAndSoftware: ["Node.js or Python", "n8n (optional)", "Remotion / FFmpeg"],
    commonMistakes: [
      { mistake: "Auto-publishing generated media straight to live social/production endpoints", fix: "Always buffer generated campaign batches behind human preview + explicit approval." },
    ],
    relatedLearningPathSlug: "production-mcp-and-langgraph-agents",
  },
  {
    slug: "visual-storytelling",
    name: "Visual Storytelling",
    tagline: "Craft emotional story arcs, color scripts, sequence pacing, visual metaphors, and documentary narrative structures.",
    iconName: "BookOpen",
    accentLabel: "Narrative Craft",
    introduction:
      "Tools only matter if the audience cares about the story being told. Visual storytelling pairs Claude's structural narrative analysis with classical dramatic craft—helping creators map setup/turn/climax emotional curves, build color-script progressions, replace exposition with visual showing, and audit pacing monotony.",
    practicalUseCases: [
      "Auditing technical case studies and product films for genuine narrative tension vs feature lists",
      "Mapping emotional energy & color-temperature transitions across sequence beats (Color Scripts)",
      "Replacing 'talking-head explains everything' prose with visual proof and environmental storytelling",
    ],
    workflowTiers: [
      { level: "beginner", title: "Three-Act Visual Beat Sheet", summary: "Turn a complex technical journey into Hook Tension, Failed Attempt, Insight Turning Point, and Concrete Proof.", deliverable: "1-page visual beat sheet without generic hype." },
      { level: "intermediate", title: "Color Script & Contrast Progression", summary: "Generate SVG palette progression strips shifting mood subtly from cold uncertainty to warm clarity.", deliverable: "6-panel SVG color script & frame notes." },
      { level: "advanced", title: "Show-Don't-Tell Dialogue Compression", summary: "Strip redundant narrator exposition wherever framing, props, or on-screen telemetry communicate the shift.", deliverable: "Revised script cutting narration runtime by 30% cleanly." },
    ],
    stepByStepGuide: [
      { step: "1. Identify Honest Conflict", detail: "Start with a concrete engineering or human obstacle—never vague marketing superlatives." },
      { step: "2. Visualize Every Turning Point", detail: "Ask: 'If the viewer muted audio right here, would the frame still tell them what changed?'" },
      { step: "3. Vary Pacing Contrasts", detail: "Alternate dense kinetic action sequences with 2-second quiet breathing holds." },
    ],
    stages: [
      { id: "vs-arc", title: "Conflict & Spine", role: "Pinpoint protagonist goal, genuine constraint/blocker, and earned transformation.", modelRecommendation: "Claude Sonnet / Opus", toolsAndSkills: ["Story Spine", "Projects"], promptFocus: "Preserve factual honesty—real bugs and trade-offs tell stronger stories than fake perfection.", qualityGate: "Can the spine be stated in 2 plain sentences without buzzwords?" },
      { id: "vs-color", title: "Color Script & Visual Motif", role: "Map light warmth, framing distance (Wide -> Close -> Wide), and recurring motifs per act.", modelRecommendation: "Claude Sonnet (Artifacts)", toolsAndSkills: ["SVG Color Script", "Storyboard Notes"], promptFocus: "Use deliberate visual contrast to mark emotional or architectural shifts.", qualityGate: "Check muted-playback intelligibility across keyframes." },
    ],
    architectureSummary: "Factual Conflict Spine -> Dramatic Beat Sheet -> SVG Color & Shot-Size Script -> Muted Playback Audit -> Final Cut",
    architectureNodes: [
      { label: "Honest Conflict", sublabel: "Goal vs constraint" },
      { label: "Beat Progression", sublabel: "Pacing & breath holds" },
      { label: "Color Script SVG", sublabel: "Palette & framing shifts" },
      { label: "Muted Audit", sublabel: "Show-don't-tell pass" },
    ],
    demoImage: {
      src: "/images/creative/film-storyboard-demo.jpg",
      alt: "Generated visual demonstration of a 3-frame visual storytelling progression with warm/cool contrast cues",
      caption: "Generated visual demonstration — 3-panel visual storytelling sequence & lighting arc.",
    },
    toolKeywords: ["story", "design", "writing", "presentation"],
    skillKeywords: ["humanizer", "design", "presentation"],
    videoKeywords: ["claude", "anthropic", "podcast"],
    officialDocs: [
      { label: "Claude Academy: AI Fluency for Creative Work", url: "https://academy.claude.com/courses/ai-fluency-for-creative-work" },
    ],
    examplePrompts: [
      {
        title: "Show-Don't-Tell Script Compression Audit",
        level: "intermediate",
        prompt:
          "Audit this narration script line by line. For every sentence explaining an emotion or technical bottleneck verbally, propose a concrete visual shot, screen diff, or sound cue that replaces the exposition cleanly.",
        expectedOutput: "Tighter A/V revision reducing word count while increasing visual proof.",
      },
    ],
    practicalExercises: ["Watch a favorite 60-second film opening muted, log every shot cut, and build a color script SVG."],
    completeProject: {
      title: "4-Minute Documentary Engineering Case Study Blueprint",
      objective: "Turn a real software architecture challenge into a visual-first narrative storyboard and color script.",
      deliverables: ["3-act factual beat sheet", "6-panel SVG color progression strip", "Compressed two-column A/V script"],
    },
    prerequisitesAndSoftware: ["Notebook or Markdown editor", "Claude Web Artifacts"],
    commonMistakes: [
      { mistake: "Reading out loud verbatim what is already printed inside bullet slides", fix: "Let narration provide context & stakes while the screen demonstrates concrete visuals." },
    ],
    relatedLearningPathSlug: "master-claude-code",
  },
];

export function getCreativeCategoryBySlug(slug: string): CreativeCategoryEntry | null {
  return CREATIVE_CATEGORIES.find((c) => c.slug === slug) ?? null;
}
