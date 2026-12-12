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

  it("includes pgvector extension, HNSW index, and GIN FTS index in SQL migration", () => {
    const sqlPath = path.join(process.cwd(), "src", "db", "migrations", "0001_initial.sql");
    const sqlText = fs.readFileSync(sqlPath, "utf-8");
    expect(sqlText).toContain("CREATE EXTENSION IF NOT EXISTS vector");
    expect(sqlText).toContain("USING hnsw (embedding vector_cosine_ops)");
    expect(sqlText).toContain("USING GIN (search_vector)");
    expect(sqlText).toContain("bookmarks_target_check");
    expect(sqlText).toContain("ratings_score_check");
  });

  it("hashes and verifies passwords with timing-safe scrypt", () => {
    const hash = hashPassword("AtlasSecurePass!2026");
    expect(hash).toContain(":");
    expect(verifyPassword("AtlasSecurePass!2026", hash)).toBe(true);
    expect(verifyPassword("WrongPassword", hash)).toBe(false);
  });
});
