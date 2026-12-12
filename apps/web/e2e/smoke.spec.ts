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
    ];
    for (const route of routes) {
      const resp = await page.goto(route);
      expect(resp?.status()).toBeLessThan(400);
    }
  });

  test("protected dashboard and admin routes redirect unauthenticated users", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/auth\/signin/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/auth\/signin/);
  });
});
