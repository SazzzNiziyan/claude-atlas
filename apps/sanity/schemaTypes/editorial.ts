import { defineField, defineType } from "sanity";

const sharedEditorialFields = [
  defineField({ name: "title", title: "Title", type: "string", validation: (r) => r.required() }),
  defineField({ name: "slug", title: "Slug", type: "slug", options: { source: "title" }, validation: (r) => r.required() }),
  defineField({ name: "summary", title: "Summary", type: "text", rows: 3, validation: (r) => r.required() }),
  defineField({
    name: "module",
    title: "Atlas Module",
    type: "string",
    options: {
      list: [
        { title: "Education", value: "education" },
        { title: "Creative Studio", value: "creative_studio" },
        { title: "Development", value: "development" },
        { title: "Automation", value: "automation" },
        { title: "Mastery", value: "mastery" },
      ],
    },
    validation: (r) => r.required(),
  }),
  defineField({
    name: "difficulty",
    title: "Difficulty",
    type: "string",
    options: { list: ["beginner", "intermediate", "advanced"] },
    initialValue: "beginner",
  }),
  defineField({ name: "estimatedMinutes", title: "Estimated Minutes", type: "number", initialValue: 20 }),
  defineField({ name: "author", title: "Author", type: "reference", to: [{ type: "author" }] }),
  defineField({ name: "coverImage", title: "Cover Image", type: "image", options: { hotspot: true } }),
  defineField({ name: "prerequisites", title: "Prerequisites", type: "array", of: [{ type: "string" }] }),
  defineField({
    name: "steps",
    title: "Interactive Checklist Steps",
    type: "array",
    of: [
      {
        type: "object",
        fields: [
          defineField({ name: "stepKey", title: "Step Key", type: "string", validation: (r) => r.required() }),
          defineField({ name: "heading", title: "Heading", type: "string", validation: (r) => r.required() }),
          defineField({ name: "instructions", title: "Instructions", type: "text" }),
          defineField({ name: "codeSnippet", title: "Code Snippet", type: "text" }),
        ],
      },
    ],
  }),
  defineField({
    name: "body",
    title: "Editorial Body",
    type: "array",
    of: [{ type: "block" }, { type: "image" }],
  }),
  defineField({ name: "publishedAt", title: "Published At", type: "datetime" }),
];

export const tutorialType = defineType({
  name: "tutorial",
  title: "Tutorial",
  type: "document",
  fields: sharedEditorialFields,
});

export const articleType = defineType({
  name: "article",
  title: "Editorial Article",
  type: "document",
  fields: sharedEditorialFields,
});

export const guideType = defineType({
  name: "guide",
  title: "Technical / Mastery Guide",
  type: "document",
  fields: sharedEditorialFields,
});

export const creativeWorkflowType = defineType({
  name: "creativeWorkflow",
  title: "Creative Studio Workflow",
  type: "document",
  fields: [
    ...sharedEditorialFields,
    defineField({
      name: "creativeDiscipline",
      title: "Creative Discipline",
      type: "string",
      options: {
        list: ["motion_graphics", "video_creation", "film_production", "reels", "image_generation", "3d_workflows", "audio_workflows", "design_workflows", "editing_workflows"],
      },
    }),
    defineField({ name: "toolchain", title: "Toolchain (e.g. Remotion, DaVinci, Blender)", type: "array", of: [{ type: "string" }] }),
  ],
});

export const courseType = defineType({
  name: "course",
  title: "Project-Based Course",
  type: "document",
  fields: [
    ...sharedEditorialFields,
    defineField({
      name: "lessons",
      title: "Course Lessons",
      type: "array",
      of: [{ type: "reference", to: [{ type: "tutorial" }, { type: "guide" }] }],
    }),
  ],
});

export const learningPathType = defineType({
  name: "learningPath",
  title: "Learning Path",
  type: "document",
  fields: [
    ...sharedEditorialFields,
    defineField({
      name: "orderedModules",
      title: "Ordered Courses & Tutorials",
      type: "array",
      of: [{ type: "reference", to: [{ type: "course" }, { type: "tutorial" }, { type: "guide" }] }],
    }),
  ],
});
