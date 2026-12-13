import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/auth", () => ({
  auth: () => Promise.resolve(null),
}));

import { POST as assistantPost } from "@/app/api/assistant/route";

describe("AI Assistant Route Validation & Offline Handling", () => {
  it("returns 400 with structured message when query is missing or too short", async () => {
    const shortReq = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: " a " }),
    });
    const res = await assistantPost(shortReq);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe("INVALID_QUERY_PAYLOAD");
    expect(data.detail?.message).toMatch(/at least 2 characters/i);
  });

  it("returns honest 503 GENAI_SERVICE_UNAVAILABLE when FastAPI backend is unreachable", async () => {
    process.env.GENAI_SERVICE_URL = "http://127.0.0.1:59998";
    const req = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: "How do I configure a PostgreSQL MCP server?",
        source_type_filter: "",
      }),
    });
    const res = await assistantPost(req);
    expect(res.status).toBe(503);
    const data = await res.json();
    expect(data.error).toBe("GENAI_SERVICE_UNAVAILABLE");
    expect(data.detail?.message).toContain("http://127.0.0.1:59998");
  });

  it("includes Droplet-to-Star morph keyframes, reduced-motion guard, and dev/prod distDir isolation", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src", "app", "globals.css"),
      "utf-8",
    );
    expect(css).toContain("@keyframes atlas-droplet-to-star-morph");
    expect(css).toContain("@keyframes atlas-star-sparkle");
    expect(css).toContain("prefers-reduced-motion: reduce");

    const nextCfg = fs.readFileSync(
      path.join(process.cwd(), "next.config.ts"),
      "utf-8",
    );
    expect(nextCfg).toContain("PHASE_DEVELOPMENT_SERVER");
    expect(nextCfg).toContain(".next-dev");
  });
});
