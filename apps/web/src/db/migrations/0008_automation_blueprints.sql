-- Migration 0008: Automated Studio Blueprints & Builder Architecture

CREATE TABLE IF NOT EXISTS "automation_blueprints" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "sort_order" integer NOT NULL DEFAULT 0,
  "title" text NOT NULL,
  "tagline" text NOT NULL,
  "short_description" text NOT NULL,
  "category" text NOT NULL,
  "difficulty" difficulty_level NOT NULL DEFAULT 'intermediate',
  "estimated_setup_minutes" integer NOT NULL DEFAULT 45,
  "icon_key" text NOT NULL DEFAULT 'workflow',
  "what_it_does" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "workflow_steps" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "required_tools" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "prerequisites" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "implementation_steps" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "claude_build_config" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "expected_results" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "troubleshooting" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "official_docs" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "related_tutorial_slugs" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "video_topics" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "related_blueprint_slugs" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "is_published" boolean NOT NULL DEFAULT true,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "automation_blueprints_sort_idx"
  ON "automation_blueprints" ("is_published", "sort_order");
