import { expect, test } from "@playwright/test";

test.describe("Claude Atlas Public & Auth Routes", () => {
  test("homepage renders editorial brand and independent Anthropic disclaimer", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Discover\. Learn\. Build\. Automate\./i })).toBeVisible();
    await expect(page.getByText(/not an official Anthropic product/i).first()).toBeVisible();
  });

  test("discovery, compare, learn, creative studio, development, automation, mastery, and assistant load", async ({
    page,
  }) => {
    const routes = [
      "/discover",
      "/discover/postgres-mcp-inspector",
      "/discover/compare",
      "/learn",
      "/learn/mcp-from-first-principles",
      "/creative-studio",
      "/development",
      "/automation",
      "/mastery",
      "/marketplace",
      "/community",
      "/assistant",
      "/videos",
      "/videos/mastering-claude-code-in-30-minutes",
      "/videos/topics",
      "/videos/topics/claude-code",
      "/videos/learning-paths",
      "/videos/creators",
      "/videos/playlists",
      "/videos/search",
    ];
    for (const route of routes) {
      const resp = await page.goto(route);
      expect(resp?.status()).toBeLessThan(400);
    }
  });

  test("video detail renders YouTube embed player and open-on-YouTube link", async ({ page }) => {
    await page.goto("/videos/mastering-claude-code-in-30-minutes");
    await expect(page.getByRole("heading", { name: /Mastering Claude Code in 30 minutes/i })).toBeVisible();
    await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/6eBSHbLKuN0"]')).toBeVisible();
    await expect(page.getByRole("link", { name: /Open on YouTube/i })).toBeVisible();
  });

  test("protected dashboard and admin routes redirect unauthenticated users", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/auth\/signin/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/auth\/signin/);
  });
});
