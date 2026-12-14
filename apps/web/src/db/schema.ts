import {
  bigint,
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * Custom Drizzle type for pgvector `vector(1536)` column.
 */
export const vector = customType<{
  data: number[];
  driverData: string;
  config: { dimensions: number };
}>({
  dataType(config) {
    return `vector(${config?.dimensions ?? 1536})`;
  },
  toDriver(value: number[]): string {
    return `[${value.join(",")}]`;
  },
  fromDriver(value: string): number[] {
    if (!value) return [];
    return value
      .replace(/^\[|\]$/g, "")
      .split(",")
      .filter(Boolean)
      .map(Number);
  },
});

/**
 * Custom Drizzle type for PostgreSQL `tsvector` full-text search column.
 */
export const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

// ============================================================================
// Enums
// ============================================================================

export const moduleEnum = pgEnum("atlas_module", [
  "discovery",
  "education",
  "creative_studio",
  "development",
  "automation",
  "mastery",
]);

export const toolTypeEnum = pgEnum("tool_type", [
  "skill",
  "plugin",
  "mcp",
  "connector",
  "agent",
  "workflow",
  "framework",
  "sdk",
  "template",
  "repository",
  "documentation",
  "course",
]);

export const resourceOriginKindEnum = pgEnum("resource_origin_kind", [
  "official_anthropic",
  "third_party",
  "community",
  "open_source",
  "educational",
  "user_submitted",
]);

export const pricingModelEnum = pgEnum("pricing_model", [
  "free",
  "open_source",
  "freemium",
  "paid",
]);

export const verificationStatusEnum = pgEnum("verification_status", [
  "pending",
  "verified",
  "rejected",
  "archived",
]);

export const publicationStatusEnum = pgEnum("publication_status", [
  "draft",
  "in_review",
  "published",
  "archived",
]);

export const compatibilitySurfaceEnum = pgEnum("compatibility_surface", [
  "claude_desktop",
  "claude_code",
  "claude_web",
  "api",
  "mcp_client",
  "n8n",
]);

export const compatibilityStatusEnum = pgEnum("compatibility_status", [
  "supported",
  "partial",
  "experimental",
  "unsupported",
]);

export const sourceTypeEnum = pgEnum("source_type", [
  "github",
  "npm",
  "pypi",
  "docs",
  "registry",
]);

export const contentTypeEnum = pgEnum("content_type", [
  "tutorial",
  "article",
  "course",
  "learning_path",
  "guide",
  "creative_workflow",
]);

export const difficultyEnum = pgEnum("difficulty_level", [
  "beginner",
  "intermediate",
  "advanced",
]);

export const progressStatusEnum = pgEnum("progress_status", [
  "not_started",
  "in_progress",
  "completed",
]);

export const moderationStatusEnum = pgEnum("moderation_status", [
  "visible",
  "flagged",
  "hidden",
]);

export const submissionStatusEnum = pgEnum("submission_status", [
  "pending",
  "in_review",
  "approved",
  "changes_requested",
  "rejected",
]);

export const discoveryRunStatusEnum = pgEnum("discovery_run_status", [
  "queued",
  "running",
  "awaiting_approval",
  "completed",
  "failed",
  "rejected",
]);

export const reviewQueueStatusEnum = pgEnum("review_queue_status", [
  "pending",
  "approved",
  "rejected",
  "needs_revision",
]);

export const guardrailSeverityEnum = pgEnum("guardrail_severity", [
  "low",
  "medium",
  "high",
  "critical",
]);

// ============================================================================
// 1. Users, Auth.js & RBAC
// ============================================================================

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    username: text("username").notNull(),
    email: text("email").notNull(),
    emailVerified: timestamp("email_verified", { withTimezone: true }),
    passwordHash: text("password_hash"),
    image: text("image"),
    bio: text("bio"),
    headline: text("headline"),
    websiteUrl: text("website_url"),
    githubHandle: text("github_handle"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("users_email_idx").on(t.email),
    uniqueIndex("users_username_idx").on(t.username),
  ],
);

export const accounts = pgTable(
  "accounts",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { withTimezone: true }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

export const roles = pgTable(
  "roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("roles_slug_idx").on(t.slug)],
);

export const permissions = pgTable(
  "permissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    key: text("key").notNull(),
    description: text("description"),
  },
  (t) => [uniqueIndex("permissions_key_idx").on(t.key)],
);

export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permissions.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.roleId, t.permissionId] })],
);

export const userRoles = pgTable(
  "user_roles",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    assignedBy: uuid("assigned_by").references(() => users.id, {
      onDelete: "set null",
    }),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.roleId] })],
);

// ============================================================================
// 2. Taxonomy, Sources, Tools, Versions, Compatibility & Tags
// ============================================================================

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    module: moduleEnum("module").notNull(),
    description: text("description"),
    icon: text("icon"),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [
    uniqueIndex("categories_slug_idx").on(t.slug),
    index("categories_module_idx").on(t.module),
  ],
);

export const sources = pgTable(
  "sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    baseUrl: text("base_url").notNull(),
    sourceType: sourceTypeEnum("source_type").notNull(),
    isApproved: boolean("is_approved").default(false).notNull(),
    isEnabled: boolean("is_enabled").default(true).notNull(),
    discoveryFrequency: text("discovery_frequency").default("weekly").notNull(),
    providerKind: text("provider_kind").default("sitemap_xml").notNull(),
    accessStatus: text("access_status").default("unverified").notNull(),
    discoveredCount: integer("discovered_count").default(0).notNull(),
    importedCount: integer("imported_count").default(0).notNull(),
    validatedCount: integer("validated_count").default(0).notNull(),
    rejectedCount: integer("rejected_count").default(0).notNull(),
    brokenLinksCount: integer("broken_links_count").default(0).notNull(),
    outdatedCount: integer("outdated_count").default(0).notNull(),
    failedCount: integer("failed_count").default(0).notNull(),
    apiQuotaNote: text("api_quota_note"),
    totalAvailableEstimate: integer("total_available_estimate"),
    inaccessibleSections: jsonb("inaccessible_sections")
      .$type<string[]>()
      .default([])
      .notNull(),
    lastDiscoveryStatus: text("last_discovery_status").default("never").notNull(),
    lastError: text("last_error"),
    lastSuccessfulSyncAt: timestamp("last_successful_sync_at", { withTimezone: true }),
    trustTier: integer("trust_tier").default(1).notNull(),
    lastFetchedAt: timestamp("last_fetched_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("sources_base_url_idx").on(t.baseUrl),
    check("sources_trust_tier_check", sql`${t.trustTier} >= 1 AND ${t.trustTier} <= 5`),
  ],
);

export const tools = pgTable(
  "tools",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    externalId: text("external_id"),
    name: text("name").notNull(),
    toolType: toolTypeEnum("tool_type").notNull(),
    tagline: text("tagline").notNull(),
    description: text("description").notNull(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    sourceId: uuid("source_id").references(() => sources.id, {
      onDelete: "set null",
    }),
    authorId: uuid("author_id").references(() => users.id, {
      onDelete: "set null",
    }),
    websiteUrl: text("website_url"),
    officialUrl: text("official_url").notNull(),
    repoUrl: text("repo_url"),
    docsUrl: text("docs_url"),
    pricingModel: pricingModelEnum("pricing_model").default("open_source").notNull(),
    verificationStatus: verificationStatusEnum("verification_status")
      .default("pending")
      .notNull(),
    publicationStatus: publicationStatusEnum("publication_status")
      .default("draft")
      .notNull(),
    isFeatured: boolean("is_featured").default(false).notNull(),
    isOfficial: boolean("is_official").default(false).notNull(),
    originKind: resourceOriginKindEnum("origin_kind").default("community").notNull(),
    licenseSpdx: text("license_spdx"),
    discoveredAt: timestamp("discovered_at", { withTimezone: true }).defaultNow(),
    difficulty: difficultyEnum("difficulty").default("intermediate").notNull(),
    prerequisites: jsonb("prerequisites").$type<string[]>().default([]).notNull(),
    permissionsNotes: text("permissions_notes"),
    examples: jsonb("examples").$type<string[]>().default([]).notNull(),
    popularityScore: integer("popularity_score").default(0).notNull(),
    availabilityStatus: text("availability_status").default("available").notNull(),
    searchVector: tsvector("search_vector"),
    installCommand: text("install_command"),
    configSnippet: jsonb("config_snippet").$type<Record<string, unknown>>(),
    documentation: jsonb("documentation")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    averageRating: numeric("average_rating", { precision: 3, scale: 2 })
      .default("0.00")
      .notNull(),
    ratingCount: integer("rating_count").default(0).notNull(),
    bookmarkCount: integer("bookmark_count").default(0).notNull(),
    evidenceSummary: text("evidence_summary"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    // Migration 0009: marketplace catalogue at scale.
    canonicalKey: text("canonical_key"),
    imageUrl: text("image_url"),
    publisherName: text("publisher_name"),
    publisherUrl: text("publisher_url"),
    publisherAvatarUrl: text("publisher_avatar_url"),
    githubStars: integer("github_stars"),
    installCount: bigint("install_count", { mode: "number" }),
    installCountSource: text("install_count_source"),
    upstreamUpdatedAt: timestamp("upstream_updated_at", { withTimezone: true }),
    publisherVerification: text("publisher_verification")
      .$type<"official" | "community" | "unverified">()
      .default("unverified")
      .notNull(),
    verificationEvidence: jsonb("verification_evidence")
      .$type<Array<{ type: string; detail: string; url?: string }>>()
      .default([])
      .notNull(),
    sourceMetadata: jsonb("source_metadata").$type<Record<string, unknown>>().default({}).notNull(),
    marketlyCategories: text("marketly_categories").array().default(sql`'{}'::text[]`).notNull(),
    atlasScore: smallint("atlas_score").default(0).notNull(),
    marketlyIndexedAt: timestamp("marketly_indexed_at", { withTimezone: true }),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("tools_slug_idx").on(t.slug),
    index("tools_type_status_idx").on(t.toolType, t.publicationStatus),
    index("tools_category_idx").on(t.categoryId),
    index("tools_featured_idx").on(t.isFeatured),
    index("tools_official_idx").on(t.isOfficial, t.publicationStatus),
  ],
);

export const toolSourceProvenance = pgTable(
  "tool_source_provenance",
  {
    toolId: uuid("tool_id")
      .notNull()
      .references(() => tools.id, { onDelete: "cascade" }),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    externalUrl: text("external_url").notNull(),
    externalId: text("external_id"),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.toolId, t.sourceId] })],
);

export const sourceDiscoveryLogs = pgTable(
  "source_discovery_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    triggeredById: uuid("triggered_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    status: text("status").notNull(),
    discoveredCount: integer("discovered_count").default(0).notNull(),
    importedCount: integer("imported_count").default(0).notNull(),
    duplicateCount: integer("duplicate_count").default(0).notNull(),
    validatedCount: integer("validated_count").default(0).notNull(),
    rejectedCount: integer("rejected_count").default(0).notNull(),
    brokenLinksCount: integer("broken_links_count").default(0).notNull(),
    failedCount: integer("failed_count").default(0).notNull(),
    inaccessibleSections: jsonb("inaccessible_sections")
      .$type<string[]>()
      .default([])
      .notNull(),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [index("source_discovery_logs_source_idx").on(t.sourceId, t.startedAt)],
);

export const toolVersions = pgTable(
  "tool_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    toolId: uuid("tool_id")
      .notNull()
      .references(() => tools.id, { onDelete: "cascade" }),
    version: text("version").notNull(),
    changelog: text("changelog"),
    minClaudeVersion: text("min_claude_version"),
    schemaSnapshot: jsonb("schema_snapshot").$type<Record<string, unknown>>(),
    releasedAt: timestamp("released_at", { withTimezone: true }).defaultNow().notNull(),
    isLatest: boolean("is_latest").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("tool_versions_unique_idx").on(t.toolId, t.version),
    index("tool_versions_tool_idx").on(t.toolId),
  ],
);

export const toolCompatibility = pgTable(
  "tool_compatibility",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    toolId: uuid("tool_id")
      .notNull()
      .references(() => tools.id, { onDelete: "cascade" }),
    surface: compatibilitySurfaceEnum("surface").notNull(),
    status: compatibilityStatusEnum("status").default("supported").notNull(),
    notes: text("notes"),
  },
  (t) => [uniqueIndex("tool_compatibility_unique_idx").on(t.toolId, t.surface)],
);

export const tags = pgTable(
  "tags",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
  },
  (t) => [uniqueIndex("tags_slug_idx").on(t.slug)],
);

export const toolTags = pgTable(
  "tool_tags",
  {
    toolId: uuid("tool_id")
      .notNull()
      .references(() => tools.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.toolId, t.tagId] })],
);

// ============================================================================
// 3. Tutorials Metadata (Sanity holds editorial body!) & Learning Progress
// ============================================================================

export const tutorialsMetadata = pgTable(
  "tutorials_metadata",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    sanityDocumentId: text("sanity_document_id").notNull(),
    sanityRevision: text("sanity_revision"),
    contentType: contentTypeEnum("content_type").notNull(),
    module: moduleEnum("module").notNull(),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    difficulty: difficultyEnum("difficulty").default("beginner").notNull(),
    estimatedMinutes: integer("estimated_minutes").default(15).notNull(),
    isFeatured: boolean("is_featured").default(false).notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("tutorials_metadata_slug_idx").on(t.slug),
    uniqueIndex("tutorials_metadata_sanity_id_idx").on(t.sanityDocumentId),
    index("tutorials_metadata_module_idx").on(t.module, t.contentType),
  ],
);

export const learningProgress = pgTable(
  "learning_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tutorialMetadataId: uuid("tutorial_metadata_id")
      .notNull()
      .references(() => tutorialsMetadata.id, { onDelete: "cascade" }),
    status: progressStatusEnum("status").default("in_progress").notNull(),
    progressPercent: integer("progress_percent").default(0).notNull(),
    completedSteps: jsonb("completed_steps").$type<string[]>().default([]).notNull(),
    lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("learning_progress_user_tutorial_idx").on(
      t.userId,
      t.tutorialMetadataId,
    ),
    check(
      "learning_progress_percent_check",
      sql`${t.progressPercent} >= 0 AND ${t.progressPercent} <= 100`,
    ),
  ],
);

// ============================================================================
// 4. Community: Bookmarks, Ratings, Reviews, Submissions, Comments, Notifications
// ============================================================================

export const bookmarks = pgTable(
  "bookmarks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetType: text("target_type").notNull(), // 'tool' | 'tutorial'
    toolId: uuid("tool_id").references(() => tools.id, { onDelete: "cascade" }),
    tutorialMetadataId: uuid("tutorial_metadata_id").references(
      () => tutorialsMetadata.id,
      { onDelete: "cascade" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("bookmarks_user_idx").on(t.userId),
    uniqueIndex("bookmarks_user_tool_idx").on(t.userId, t.toolId),
    uniqueIndex("bookmarks_user_tutorial_idx").on(t.userId, t.tutorialMetadataId),
    check(
      "bookmarks_target_check",
      sql`(${t.targetType} = 'tool' AND ${t.toolId} IS NOT NULL AND ${t.tutorialMetadataId} IS NULL) OR (${t.targetType} = 'tutorial' AND ${t.tutorialMetadataId} IS NOT NULL AND ${t.toolId} IS NULL)`,
    ),
  ],
);

export const ratings = pgTable(
  "ratings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    toolId: uuid("tool_id")
      .notNull()
      .references(() => tools.id, { onDelete: "cascade" }),
    score: integer("score").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("ratings_user_tool_idx").on(t.userId, t.toolId),
    check("ratings_score_check", sql`${t.score} >= 1 AND ${t.score} <= 5`),
  ],
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    toolId: uuid("tool_id")
      .notNull()
      .references(() => tools.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    pros: text("pros"),
    cons: text("cons"),
    moderationStatus: moderationStatusEnum("moderation_status")
      .default("visible")
      .notNull(),
    helpfulCount: integer("helpful_count").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("reviews_tool_idx").on(t.toolId, t.moderationStatus),
    index("reviews_user_idx").on(t.userId),
  ],
);

export const submissions = pgTable(
  "submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    submitterId: uuid("submitter_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    submissionType: toolTypeEnum("submission_type").notNull(),
    title: text("title").notNull(),
    proposedSlug: text("proposed_slug").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    sourceUrl: text("source_url").notNull(),
    status: submissionStatusEnum("status").default("pending").notNull(),
    reviewerId: uuid("reviewer_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewNotes: text("review_notes"),
    approvedToolId: uuid("approved_tool_id").references(() => tools.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("submissions_status_idx").on(t.status),
    index("submissions_submitter_idx").on(t.submitterId),
  ],
);

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetType: text("target_type").notNull(), // 'tool' | 'tutorial' | 'discussion'
    toolId: uuid("tool_id").references(() => tools.id, { onDelete: "cascade" }),
    tutorialMetadataId: uuid("tutorial_metadata_id").references(
      () => tutorialsMetadata.id,
      { onDelete: "cascade" },
    ),
    parentId: uuid("parent_id"),
    body: text("body").notNull(),
    isReported: boolean("is_reported").default(false).notNull(),
    moderationStatus: moderationStatusEnum("moderation_status")
      .default("visible")
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("comments_tool_idx").on(t.toolId),
    index("comments_tutorial_idx").on(t.tutorialMetadataId),
    index("comments_reported_idx").on(t.isReported),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    notificationType: text("notification_type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    linkUrl: text("link_url"),
    isRead: boolean("is_read").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("notifications_user_read_idx").on(t.userId, t.isRead)],
);

// ============================================================================
// 5. Discovery, Review Queues, Agent Executions, Prompts, RAG, Evals, Audit
// ============================================================================

export const discoveryRuns = pgTable(
  "discovery_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    triggeredById: uuid("triggered_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    sourceId: uuid("source_id").references(() => sources.id, {
      onDelete: "set null",
    }),
    query: text("query").notNull(),
    threadId: text("thread_id").notNull(),
    status: discoveryRunStatusEnum("status").default("queued").notNull(),
    discoveredCount: integer("discovered_count").default(0).notNull(),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("discovery_runs_thread_idx").on(t.threadId),
    index("discovery_runs_status_idx").on(t.status),
  ],
);

export const reviewQueues = pgTable(
  "review_queues",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    discoveryRunId: uuid("discovery_run_id").references(() => discoveryRuns.id, {
      onDelete: "cascade",
    }),
    submissionId: uuid("submission_id").references(() => submissions.id, {
      onDelete: "cascade",
    }),
    queueType: text("queue_type").notNull(), // 'discovery_candidate' | 'community_submission' | 'reported_content'
    candidateTitle: text("candidate_title").notNull(),
    candidatePayload: jsonb("candidate_payload")
      .$type<Record<string, unknown>>()
      .notNull(),
    evidence: jsonb("evidence").$type<Record<string, unknown>>().notNull(),
    guardrailSummary: jsonb("guardrail_summary").$type<Record<string, unknown>>(),
    status: reviewQueueStatusEnum("status").default("pending").notNull(),
    assignedReviewerId: uuid("assigned_reviewer_id").references(() => users.id, {
      onDelete: "set null",
    }),
    decisionNotes: text("decision_notes"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("review_queues_status_idx").on(t.status, t.queueType),
    index("review_queues_discovery_idx").on(t.discoveryRunId),
  ],
);

export const agentExecutions = pgTable(
  "agent_executions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id").references(() => discoveryRuns.id, {
      onDelete: "set null",
    }),
    threadId: text("thread_id").notNull(),
    agentName: text("agent_name").notNull(),
    graphName: text("graph_name").notNull(),
    stepName: text("step_name").notNull(),
    status: text("status").notNull(),
    inputSummary: jsonb("input_summary").$type<Record<string, unknown>>(),
    outputSummary: jsonb("output_summary").$type<Record<string, unknown>>(),
    langsmithRunId: text("langsmith_run_id"),
    latencyMs: integer("latency_ms").default(0).notNull(),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    index("agent_executions_thread_idx").on(t.threadId),
    index("agent_executions_agent_idx").on(t.agentName, t.startedAt),
  ],
);

export const promptVersions = pgTable(
  "prompt_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    promptKey: text("prompt_key").notNull(),
    version: integer("version").notNull(),
    systemPrompt: text("system_prompt").notNull(),
    modelTier: text("model_tier").default("balanced").notNull(),
    temperature: numeric("temperature", { precision: 3, scale: 2 })
      .default("0.20")
      .notNull(),
    maxTokens: integer("max_tokens").default(1536).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdById: uuid("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("prompt_versions_key_ver_idx").on(t.promptKey, t.version),
  ],
);

export const knowledgeDocuments = pgTable(
  "knowledge_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceType: text("source_type").notNull(), // 'sanity_tutorial' | 'tool_entry' | 'official_doc' | 'workflow'
    externalId: text("external_id").notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    sourceUrl: text("source_url").notNull(),
    contentHash: text("content_hash").notNull(),
    isApproved: boolean("is_approved").default(false).notNull(),
    lastIndexedAt: timestamp("last_indexed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("knowledge_documents_external_idx").on(t.sourceType, t.externalId),
    index("knowledge_documents_approved_idx").on(t.isApproved),
  ],
);

export const documentChunks = pgTable(
  "document_chunks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => knowledgeDocuments.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    content: text("content").notNull(),
    tokenCount: integer("token_count").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    /** Legacy 1536-d OpenAI vectors; no longer read or written (kept until re-embedding is confirmed). */
    embedding: vector("embedding", { dimensions: 1536 }),
    /** 768-d Gemini `gemini-embedding-001` vectors (migration 0012). */
    embedding768: vector("embedding_768", { dimensions: 768 }),
    /** Model that produced `embedding768`; retrieval only compares vectors from one model. */
    embeddingModel: text("embedding_model"),
    searchVector: tsvector("search_vector"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("document_chunks_doc_idx").on(t.documentId, t.chunkIndex),
  ],
);

export const aiUsage = pgTable(
  "ai_usage",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    agentName: text("agent_name").notNull(),
    model: text("model").notNull(),
    promptKey: text("prompt_key").notNull(),
    promptVersion: integer("prompt_version").default(1).notNull(),
    inputTokens: integer("input_tokens").default(0).notNull(),
    outputTokens: integer("output_tokens").default(0).notNull(),
    cachedInputTokens: integer("cached_input_tokens").default(0).notNull(),
    embeddingTokens: integer("embedding_tokens").default(0).notNull(),
    estimatedCostUsd: numeric("estimated_cost_usd", { precision: 10, scale: 6 })
      .default("0.000000")
      .notNull(),
    latencyMs: integer("latency_ms").default(0).notNull(),
    cacheHit: boolean("cache_hit").default(false).notNull(),
    langsmithTraceId: text("langsmith_trace_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("ai_usage_created_idx").on(t.createdAt),
    index("ai_usage_model_idx").on(t.model, t.agentName),
  ],
);

export const evaluations = pgTable(
  "evaluations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    datasetName: text("dataset_name").notNull(),
    experimentName: text("experiment_name").notNull(),
    metricName: text("metric_name").notNull(),
    score: numeric("score", { precision: 5, scale: 4 }).notNull(),
    passed: boolean("passed").default(false).notNull(),
    details: jsonb("details").$type<Record<string, unknown>>().default({}).notNull(),
    langsmithExperimentId: text("langsmith_experiment_id"),
    runById: uuid("run_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("evaluations_dataset_idx").on(t.datasetName, t.createdAt),
  ],
);

export const guardrailEvents = pgTable(
  "guardrail_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    eventType: text("event_type").notNull(),
    severity: guardrailSeverityEnum("severity").default("medium").notNull(),
    ruleName: text("rule_name").notNull(),
    blocked: boolean("blocked").default(true).notNull(),
    payloadExcerpt: text("payload_excerpt"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("guardrail_events_type_idx").on(t.eventType, t.severity, t.createdAt),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    ipAddress: text("ip_address"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("audit_logs_actor_idx").on(t.actorId, t.createdAt),
    index("audit_logs_resource_idx").on(t.resourceType, t.resourceId),
  ],
);

export const systemSettings = pgTable("system_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull(),
  description: text("description"),
  updatedById: uuid("updated_by_id").references(() => users.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 6. YouTube Research & Video Learning Hub
// ============================================================================

export const channelClassificationEnum = pgEnum("channel_classification", [
  "official",
  "community",
]);

export const videoDomainEnum = pgEnum("video_domain", [
  "claude_ecosystem",
  "ai_development",
  "automation",
  "creative_applications",
  "software_engineering",
]);

export const videoAvailabilityEnum = pgEnum("video_availability", [
  "available",
  "unavailable",
  "private",
  "deleted",
  "age_restricted",
  "embed_disabled",
]);

export const learningStepFormatEnum = pgEnum("learning_step_format", [
  "video",
  "documentation",
  "tutorial",
  "tool_setup",
  "project",
  "assessment",
]);

export const videoChannels = pgTable(
  "video_channels",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    youtubeChannelId: text("youtube_channel_id").notNull(),
    handle: text("handle"),
    name: text("name").notNull(),
    channelUrl: text("channel_url").notNull(),
    description: text("description").default("").notNull(),
    officialClassification: channelClassificationEnum("official_classification")
      .default("community")
      .notNull(),
    topicsCovered: jsonb("topics_covered").$type<string[]>().default([]).notNull(),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("video_channels_yt_id_idx").on(t.youtubeChannelId)],
);

export const videoCategories = pgTable(
  "video_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    domain: videoDomainEnum("domain").notNull(),
    description: text("description"),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [
    uniqueIndex("video_categories_slug_idx").on(t.slug),
    index("video_categories_domain_idx").on(t.domain),
  ],
);

export const videoTopics = pgTable(
  "video_topics",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => videoCategories.id, { onDelete: "cascade" }),
    description: text("description"),
  },
  (t) => [
    uniqueIndex("video_topics_slug_idx").on(t.slug),
    index("video_topics_category_idx").on(t.categoryId),
  ],
);

export const videos = pgTable(
  "videos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    youtubeVideoId: text("youtube_video_id").notNull(),
    slug: text("slug").notNull(),
    canonicalUrl: text("canonical_url").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    whyUseful: text("why_useful").notNull(),
    prerequisites: jsonb("prerequisites").$type<string[]>().default([]).notNull(),
    thumbnailUrl: text("thumbnail_url").notNull(),
    channelId: uuid("channel_id")
      .notNull()
      .references(() => videoChannels.id, { onDelete: "restrict" }),
    categoryId: uuid("category_id").references(() => videoCategories.id, {
      onDelete: "set null",
    }),
    durationSeconds: integer("duration_seconds"),
    durationLabel: text("duration_label"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    difficulty: difficultyEnum("difficulty").default("beginner").notNull(),
    isFeatured: boolean("is_featured").default(false).notNull(),
    isOfficial: boolean("is_official").default(false).notNull(),
    popularityScore: integer("popularity_score").default(0).notNull(),
    availabilityStatus: videoAvailabilityEnum("availability_status")
      .default("available")
      .notNull(),
    embeddingAllowed: boolean("embedding_allowed").default(true).notNull(),
    transcriptAvailable: boolean("transcript_available").default(false).notNull(),
    transcriptSummary: text("transcript_summary"),
    provenanceSource: text("provenance_source").default("youtube_oembed").notNull(),
    reviewStatus: reviewQueueStatusEnum("review_status").default("pending").notNull(),
    publicationStatus: publicationStatusEnum("publication_status")
      .default("draft")
      .notNull(),
    searchVector: tsvector("search_vector"),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("videos_yt_id_idx").on(t.youtubeVideoId),
    uniqueIndex("videos_slug_idx").on(t.slug),
    index("videos_pub_review_idx").on(t.publicationStatus, t.reviewStatus, t.difficulty),
    index("videos_channel_idx").on(t.channelId),
  ],
);

export const videoTopicLinks = pgTable(
  "video_topic_links",
  {
    videoId: uuid("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    topicId: uuid("topic_id")
      .notNull()
      .references(() => videoTopics.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.videoId, t.topicId] })],
);

export const videoPlaylists = pgTable(
  "video_playlists",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    difficulty: difficultyEnum("difficulty").default("beginner").notNull(),
    isFeatured: boolean("is_featured").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("video_playlists_slug_idx").on(t.slug)],
);

export const videoPlaylistItems = pgTable(
  "video_playlist_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    playlistId: uuid("playlist_id")
      .notNull()
      .references(() => videoPlaylists.id, { onDelete: "cascade" }),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [uniqueIndex("video_playlist_items_unique_idx").on(t.playlistId, t.videoId)],
);

export const videoLearningPaths = pgTable(
  "video_learning_paths",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    difficulty: difficultyEnum("difficulty").default("beginner").notNull(),
    estimatedMinutes: integer("estimated_minutes").default(60).notNull(),
    prerequisites: jsonb("prerequisites").$type<string[]>().default([]).notNull(),
    projectRecommendation: text("project_recommendation"),
    isFeatured: boolean("is_featured").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("video_learning_paths_slug_idx").on(t.slug)],
);

export const videoLearningPathSteps = pgTable(
  "video_learning_path_steps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    learningPathId: uuid("learning_path_id")
      .notNull()
      .references(() => videoLearningPaths.id, { onDelete: "cascade" }),
    stepKey: text("step_key").notNull(),
    stepOrder: integer("step_order").notNull(),
    stepFormat: learningStepFormatEnum("step_format").notNull(),
    title: text("title").notNull(),
    instructions: text("instructions").notNull(),
    videoId: uuid("video_id").references(() => videos.id, { onDelete: "set null" }),
    tutorialMetadataId: uuid("tutorial_metadata_id").references(
      () => tutorialsMetadata.id,
      { onDelete: "set null" },
    ),
    toolId: uuid("tool_id").references(() => tools.id, { onDelete: "set null" }),
    externalDocUrl: text("external_doc_url"),
  },
  (t) => [uniqueIndex("video_lp_steps_unique_idx").on(t.learningPathId, t.stepKey)],
);

export const videoTutorialLinks = pgTable(
  "video_tutorial_links",
  {
    videoId: uuid("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    tutorialMetadataId: uuid("tutorial_metadata_id")
      .notNull()
      .references(() => tutorialsMetadata.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.videoId, t.tutorialMetadataId] })],
);

export const videoToolLinks = pgTable(
  "video_tool_links",
  {
    videoId: uuid("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    toolId: uuid("tool_id")
      .notNull()
      .references(() => tools.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.videoId, t.toolId] })],
);

export const videoVerificationHistory = pgTable(
  "video_verification_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    availabilityStatus: videoAvailabilityEnum("availability_status").notNull(),
    embeddingAllowed: boolean("embedding_allowed").notNull(),
    httpStatus: integer("http_status"),
    notes: text("notes"),
    checkedById: uuid("checked_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    checkedAt: timestamp("checked_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("video_verification_history_video_idx").on(t.videoId, t.checkedAt)],
);

export const videoDiscoveryRuns = pgTable(
  "video_discovery_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    triggeredById: uuid("triggered_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    provider: text("provider").notNull(),
    query: text("query").notNull(),
    status: discoveryRunStatusEnum("status").default("queued").notNull(),
    discoveredCount: integer("discovered_count").default(0).notNull(),
    duplicateCount: integer("duplicate_count").default(0).notNull(),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [index("video_discovery_runs_status_idx").on(t.status, t.startedAt)],
);

export const userVideoBookmarks = pgTable(
  "user_video_bookmarks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("user_video_bookmarks_unique_idx").on(t.userId, t.videoId)],
);

export const userVideoProgress = pgTable(
  "user_video_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    status: progressStatusEnum("status").default("in_progress").notNull(),
    progressPercent: integer("progress_percent").default(0).notNull(),
    lastWatchedAt: timestamp("last_watched_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("user_video_progress_unique_idx").on(t.userId, t.videoId),
    check(
      "user_video_progress_pct_check",
      sql`${t.progressPercent} >= 0 AND ${t.progressPercent} <= 100`,
    ),
  ],
);

export const userLearningPathProgress = pgTable(
  "user_learning_path_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    learningPathId: uuid("learning_path_id")
      .notNull()
      .references(() => videoLearningPaths.id, { onDelete: "cascade" }),
    completedStepKeys: jsonb("completed_step_keys")
      .$type<string[]>()
      .default([])
      .notNull(),
    progressPercent: integer("progress_percent").default(0).notNull(),
    lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("user_lp_progress_unique_idx").on(t.userId, t.learningPathId),
    check(
      "user_lp_progress_pct_check",
      sql`${t.progressPercent} >= 0 AND ${t.progressPercent} <= 100`,
    ),
  ],
);

// ============================================================================
// 7. AI News, Editorial Blog & Community Pulse
// ============================================================================

export const newsSources = pgTable(
  "news_sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    publisher: text("publisher").notNull(),
    feedUrl: text("feed_url").notNull(),
    homepageUrl: text("homepage_url").notNull(),
    sourceType: text("source_type").default("rss").notNull(),
    isApproved: boolean("is_approved").default(true).notNull(),
    isEnabled: boolean("is_enabled").default(true).notNull(),
    lastFetchedAt: timestamp("last_fetched_at", { withTimezone: true }),
    lastError: text("last_error"),
    articleCount: integer("article_count").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("news_sources_enabled_idx").on(t.isApproved, t.isEnabled)],
);

export const blogArticles = pgTable(
  "blog_articles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    seoDescription: text("seo_description").notNull(),
    summary: text("summary").notNull(),
    bodyMarkdown: text("body_markdown").notNull(),
    categorySlug: text("category_slug").notNull(),
    categoryName: text("category_name").notNull(),
    tags: jsonb("tags").$type<string[]>().default([]).notNull(),
    entities: jsonb("entities").$type<string[]>().default([]).notNull(),
    authorSlug: text("author_slug").default("claude-atlas-editorial").notNull(),
    authorName: text("author_name").default("Claude Atlas Editorial").notNull(),
    authorRole: text("author_role").default("Independent Technical Editors").notNull(),
    reportingKind: text("reporting_kind").default("original_analysis").notNull(),
    canonicalSourceUrl: text("canonical_source_url").unique(),
    sourcePublisher: text("source_publisher"),
    sourceReferences: jsonb("source_references")
      .$type<Array<{ label: string; url: string }>>()
      .default([])
      .notNull(),
    featuredImageUrl: text("featured_image_url"),
    editorialStatus: text("editorial_status").default("pending_review").notNull(),
    isFeatured: boolean("is_featured").default(false).notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    retrievedAt: timestamp("retrieved_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("blog_articles_status_pub_idx").on(t.editorialStatus, t.publishedAt),
    index("blog_articles_category_idx").on(t.categorySlug, t.editorialStatus),
  ],
);

export const socialPulsePosts = pgTable(
  "social_pulse_posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    platform: text("platform").notNull(),
    authorName: text("author_name").notNull(),
    authorHandle: text("author_handle").notNull(),
    postText: text("post_text").notNull(),
    editorialContext: text("editorial_context").notNull(),
    originalUrl: text("original_url").notNull().unique(),
    topicSlug: text("topic_slug").notNull(),
    topicLabel: text("topic_label").notNull(),
    relatedAtlasHref: text("related_atlas_href"),
    relatedAtlasLabel: text("related_atlas_label"),
    mediaPreviewUrl: text("media_preview_url"),
    moderationStatus: text("moderation_status").default("pending").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("social_pulse_status_pub_idx").on(t.moderationStatus, t.publishedAt),
    index("social_pulse_platform_idx").on(t.platform, t.moderationStatus),
  ],
);

// ============================================================================
// 8. Automated Studio Blueprints
// ============================================================================

export const automationBlueprints = pgTable(
  "automation_blueprints",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    sortOrder: integer("sort_order").default(0).notNull(),
    title: text("title").notNull(),
    tagline: text("tagline").notNull(),
    shortDescription: text("short_description").notNull(),
    category: text("category").notNull(),
    difficulty: difficultyEnum("difficulty").default("intermediate").notNull(),
    estimatedSetupMinutes: integer("estimated_setup_minutes").default(45).notNull(),
    iconKey: text("icon_key").default("workflow").notNull(),
    whatItDoes: jsonb("what_it_does")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    workflowSteps: jsonb("workflow_steps")
      .$type<Array<Record<string, unknown>>>()
      .default([])
      .notNull(),
    requiredTools: jsonb("required_tools")
      .$type<Array<Record<string, unknown>>>()
      .default([])
      .notNull(),
    prerequisites: jsonb("prerequisites")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    implementationSteps: jsonb("implementation_steps")
      .$type<Array<Record<string, unknown>>>()
      .default([])
      .notNull(),
    claudeBuildConfig: jsonb("claude_build_config")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    expectedResults: jsonb("expected_results")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    troubleshooting: jsonb("troubleshooting")
      .$type<Array<Record<string, unknown>>>()
      .default([])
      .notNull(),
    officialDocs: jsonb("official_docs")
      .$type<Array<Record<string, unknown>>>()
      .default([])
      .notNull(),
    relatedTutorialSlugs: jsonb("related_tutorial_slugs")
      .$type<string[]>()
      .default([])
      .notNull(),
    videoTopics: jsonb("video_topics").$type<string[]>().default([]).notNull(),
    relatedBlueprintSlugs: jsonb("related_blueprint_slugs")
      .$type<string[]>()
      .default([])
      .notNull(),
    isPublished: boolean("is_published").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("automation_blueprints_sort_idx").on(t.isPublished, t.sortOrder)],
);

// Migration 0009: catalogue synchronisation bookkeeping.
export const catalogSyncRuns = pgTable(
  "catalog_sync_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceKey: text("source_key").notNull(),
    status: text("status").$type<"running" | "completed" | "partial" | "failed">().default("running").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    discoveredCount: integer("discovered_count").default(0).notNull(),
    insertedCount: integer("inserted_count").default(0).notNull(),
    updatedCount: integer("updated_count").default(0).notNull(),
    unchangedCount: integer("unchanged_count").default(0).notNull(),
    duplicateCount: integer("duplicate_count").default(0).notNull(),
    rejectedCount: integer("rejected_count").default(0).notNull(),
    failedCount: integer("failed_count").default(0).notNull(),
    notes: jsonb("notes").$type<Record<string, unknown>>().default({}).notNull(),
    error: text("error"),
  },
  (t) => [index("catalog_sync_runs_source_idx").on(t.sourceKey, t.startedAt)],
);

export const catalogSyncCheckpoints = pgTable("catalog_sync_checkpoints", {
  sourceKey: text("source_key").primaryKey(),
  cursor: jsonb("cursor").$type<Record<string, unknown>>().default({}).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
