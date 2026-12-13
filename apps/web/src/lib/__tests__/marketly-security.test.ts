import { describe, expect, it } from "vitest";
import { listPublishedTools } from "@/lib/catalog";
import { safeExternalHref } from "@/lib/resource-links";
import { serializeJsonLd } from "@/lib/seo";

describe("safeExternalHref (stored-XSS guard for third-party URLs)", () => {
  it.each([
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    " javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "http://example.com",
    "//evil.example",
    "/relative",
    "",
    null,
    undefined,
  ])("rejects %s", (input) => {
    expect(safeExternalHref(input as string | null | undefined)).toBeNull();
  });

  it("accepts https URLs", () => {
    expect(safeExternalHref("https://github.com/anthropics/skills")).toBe("https://github.com/anthropics/skills");
  });
});

describe("serializeJsonLd (script-breakout guard)", () => {
  it("escapes characters that can close a <script> element", () => {
    const payload = { name: "</script><script>alert(1)</script>", other: "a & b  " };
    const out = serializeJsonLd(payload);
    expect(out).not.toContain("</script>");
    expect(out).not.toContain("<");
    expect(out).not.toContain("&");
    expect(JSON.parse(out)).toEqual(payload); // still valid, lossless JSON
  });
});

describe("listPublishedTools input validation", () => {
  it("returns an empty, DB-connected result for invalid enum filters instead of falling back", async () => {
    for (const filters of [
      { toolType: "not-a-type" },
      { surface: "'; DROP TABLE tools; --" },
      { difficulty: "expert" },
      { pricing: "free'" },
      { toolTypes: ["bogus"] },
    ]) {
      const r = await listPublishedTools(filters);
      expect(r.tools).toEqual([]);
      expect(r.dbConnected).toBe(true);
    }
  });
});
