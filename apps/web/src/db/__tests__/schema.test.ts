import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as schema from "../schema";
import { hashPassword, verifyPassword } from "../../lib/password";

describe("Database Schema & Migrations", () => {
  it("exports all required normalized domain tables", () => {
    const requiredTables = [
      "users",
      "roles",
      "permissions",
      "rolePermissions",
      "userRoles",
      "categories",
      "tools",
      "toolVersions",
      "toolCompatibility",
      "sources",
      "tags",
      "toolTags",
      "tutorialsMetadata",
      "bookmarks",
      "reviews",
      "ratings",
      "submissions",
      "comments",
      "notifications",
      "learningProgress",
      "discoveryRuns",
      "reviewQueues",
      "agentExecutions",
      "promptVersions",
      "knowledgeDocuments",
      "documentChunks",
      "aiUsage",
      "evaluations",
      "guardrailEvents",
      "auditLogs",
      "systemSettings",
      "videoChannels",
      "videoCategories",
      "videoTopics",
      "videos",
      "videoTopicLinks",
      "videoPlaylists",
      "videoPlaylistItems",
      "videoLearningPaths",
      "videoLearningPathSteps",
      "videoTutorialLinks",
      "videoToolLinks",
      "videoVerificationHistory",
      "videoDiscoveryRuns",
      "userVideoBookmarks",
      "userVideoProgress",
      "userLearningPathProgress",
      "toolSourceProvenance",
      "sourceDiscoveryLogs",
      "automationBlueprints",
    ];

    for (const table of requiredTables) {
      expect(schema).toHaveProperty(table);
    }
  });

  it("does not duplicate editorial body text inside tutorials_metadata", () => {
    const cols = Object.keys(schema.tutorialsMetadata);
    expect(cols).toContain("sanityDocumentId");
    expect(cols).not.toContain("body");
    expect(cols).not.toContain("markdownBody");
  });

  it("includes pgvector extension, HNSW index, and GIN FTS index in SQL migrations", () => {
    const sqlPath = path.join(process.cwd(), "src", "db", "migrations", "0001_initial.sql");
    const sqlText = fs.readFileSync(sqlPath, "utf-8");
    expect(sqlText).toContain("CREATE EXTENSION IF NOT EXISTS vector");
    expect(sqlText).toContain("USING hnsw (embedding vector_cosine_ops)");
    expect(sqlText).toContain("USING GIN (search_vector)");
    expect(sqlText).toContain("bookmarks_target_check");
    expect(sqlText).toContain("ratings_score_check");

    const ytSqlPath = path.join(process.cwd(), "src", "db", "migrations", "0002_youtube_learning_hub.sql");
    const ytSql = fs.readFileSync(ytSqlPath, "utf-8");
    expect(ytSql).toContain("CREATE TABLE IF NOT EXISTS videos");
    expect(ytSql).toContain("videos_fts_idx ON videos USING GIN (search_vector)");
    expect(ytSql).toContain("user_video_progress_pct_check");

    const extSqlPath = path.join(process.cwd(), "src", "db", "migrations", "0003_external_ecosystem_catalogue.sql");
    const extSql = fs.readFileSync(extSqlPath, "utf-8");
    expect(extSql).toContain("CREATE TABLE IF NOT EXISTS tool_source_provenance");
    expect(extSql).toContain("CREATE TABLE IF NOT EXISTS source_discovery_logs");
    expect(extSql).toContain("tools_fts_idx ON tools USING GIN (search_vector)");

    const monSqlPath = path.join(process.cwd(), "src", "db", "migrations", "0004_source_monitoring_provenance.sql");
    const monSql = fs.readFileSync(monSqlPath, "utf-8");
    expect(monSql).toContain("resource_origin_kind");
    expect(monSql).toContain("broken_links_count");
    expect(monSql).toContain("license_spdx");

    const webSqlPath = path.join(process.cwd(), "src", "db", "migrations", "0005_resource_website_url.sql");
    const webSql = fs.readFileSync(webSqlPath, "utf-8");
    expect(webSql).toContain("ADD COLUMN IF NOT EXISTS website_url text");
    expect(Object.keys(schema.tools)).toContain("websiteUrl");

    const autoSqlPath = path.join(process.cwd(), "src", "db", "migrations", "0008_automation_blueprints.sql");
    const autoSql = fs.readFileSync(autoSqlPath, "utf-8");
    expect(autoSql).toContain('CREATE TABLE IF NOT EXISTS "automation_blueprints"');
  });

  it("hashes and verifies passwords with timing-safe scrypt", () => {
    const hash = hashPassword("AtlasSecurePass!2026");
    expect(hash).toContain(":");
    expect(verifyPassword("AtlasSecurePass!2026", hash)).toBe(true);
    expect(verifyPassword("WrongPassword", hash)).toBe(false);
  });
});
