import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const APP_ROOT = path.resolve(process.cwd(), "src/app");

const FIXED_ROUTES = [
  { route: "videos", keyedSearchParams: false },
  { route: "blog", keyedSearchParams: true },
  { route: "learn", keyedSearchParams: true },
  { route: "community", keyedSearchParams: false },
  { route: "build/automation", keyedSearchParams: false },
] as const;

describe("Same-route navigation loading boundaries (Next 15 regression guard)", () => {
  for (const { route, keyedSearchParams } of FIXED_ROUTES) {
    it(`omits segment-level loading.tsx on /${route} and uses inline Suspense fallback`, () => {
      const loadingPath = path.join(APP_ROOT, route, "loading.tsx");
      const pagePath = path.join(APP_ROOT, route, "page.tsx");

      expect(existsSync(loadingPath)).toBe(false);
      expect(existsSync(pagePath)).toBe(true);

      const source = readFileSync(pagePath, "utf8");
      expect(source).toMatch(/<Suspense[\s\S]*fallback=/);
      if (keyedSearchParams) {
        expect(source).toMatch(/<Suspense[\s\S]*key=/);
      }
    });
  }
});
