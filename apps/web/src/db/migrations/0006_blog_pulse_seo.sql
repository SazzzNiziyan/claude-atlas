-- Migration 0006: AI News, Editorial Blog & Community Pulse

CREATE TABLE IF NOT EXISTS "news_sources" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "publisher" text NOT NULL,
  "feed_url" text NOT NULL,
  "homepage_url" text NOT NULL,
  "source_type" text NOT NULL DEFAULT 'rss',
  "is_approved" boolean NOT NULL DEFAULT true,
  "is_enabled" boolean NOT NULL DEFAULT true,
  "last_fetched_at" timestamp with time zone,
  "last_error" text,
  "article_count" integer NOT NULL DEFAULT 0,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "news_sources_enabled_idx"
  ON "news_sources" ("is_approved", "is_enabled");

CREATE TABLE IF NOT EXISTS "blog_articles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "title" text NOT NULL,
  "seo_description" text NOT NULL,
  "summary" text NOT NULL,
  "body_markdown" text NOT NULL,
  "category_slug" text NOT NULL,
  "category_name" text NOT NULL,
  "tags" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "entities" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "author_slug" text NOT NULL DEFAULT 'claude-atlas-editorial',
  "author_name" text NOT NULL DEFAULT 'Claude Atlas Editorial',
  "author_role" text NOT NULL DEFAULT 'Independent Technical Editors',
  "reporting_kind" text NOT NULL DEFAULT 'original_analysis',
  "canonical_source_url" text UNIQUE,
  "source_publisher" text,
  "source_references" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "featured_image_url" text,
  "editorial_status" text NOT NULL DEFAULT 'pending_review',
  "is_featured" boolean NOT NULL DEFAULT false,
  "published_at" timestamp with time zone,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  "retrieved_at" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "blog_articles_status_pub_idx"
  ON "blog_articles" ("editorial_status", "published_at");

CREATE INDEX IF NOT EXISTS "blog_articles_category_idx"
  ON "blog_articles" ("category_slug", "editorial_status");

CREATE TABLE IF NOT EXISTS "social_pulse_posts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "platform" text NOT NULL,
  "author_name" text NOT NULL,
  "author_handle" text NOT NULL,
  "post_text" text NOT NULL,
  "editorial_context" text NOT NULL,
  "original_url" text NOT NULL UNIQUE,
  "topic_slug" text NOT NULL,
  "topic_label" text NOT NULL,
  "related_atlas_href" text,
  "related_atlas_label" text,
  "media_preview_url" text,
  "moderation_status" text NOT NULL DEFAULT 'pending',
  "published_at" timestamp with time zone NOT NULL DEFAULT now(),
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "social_pulse_status_pub_idx"
  ON "social_pulse_posts" ("moderation_status", "published_at");

CREATE INDEX IF NOT EXISTS "social_pulse_platform_idx"
  ON "social_pulse_posts" ("platform", "moderation_status");
