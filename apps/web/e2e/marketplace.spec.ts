import { expect, test, type Page } from "@playwright/test";

/**
 * Marketplace information architecture on both entry points:
 * /marketly (overview + /marketly/{section}/...) and /discover (Browse All).
 */

const SECTION_TABS = ["Skills", "MCP Servers", "Plugins", "Others"];

async function shownTotal(page: Page): Promise<number> {
  const text = await page.getByText(/Showing \d+–\d+ of [\d,]+ resources|0 matching resources/).first().innerText();
  const m = text.match(/of ([\d,]+)/);
  return m ? Number(m[1].replace(/,/g, "")) : 0;
}

function sidebar(page: Page) {
  return page.getByRole("complementary", { name: /Catalogue category sidebar/i });
}

test.describe("Marketplace: /marketly and /discover share one IA", () => {
  test("/marketly keeps its homepage content and shows exactly four section tabs", async ({ page }) => {
    await page.goto("/marketly");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const heading of ["Popular Resources", "Recently Added", "Popular Categories"]) {
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    }
    const tabs = page.getByRole("navigation", { name: "Marketplace sections" });
    const links = tabs.getByRole("link");
    await expect(links).toHaveCount(4);
    for (const [i, label] of SECTION_TABS.entries()) {
      await expect(links.nth(i)).toContainText(label);
    }
    await expect(links.nth(2)).toHaveAttribute("href", "/marketly/plugins");
  });

  test("Marketly section -> nested category: heading, breadcrumbs, active state, refresh and history", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto("/marketly");
    await page.getByRole("navigation", { name: "Marketplace sections" }).getByRole("link", { name: /^Plugins/ }).click();
    await expect(page).toHaveURL(/\/marketly\/plugins$/);
    await expect(page.getByRole("heading", { level: 1, name: "All Plugins" })).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Marketplace sections" }).getByRole("link", { name: /^Plugins/ }),
    ).toHaveAttribute("aria-current", "page");

    // The same category name exists under several sections; target the Plugins one by URL.
    const catSelector = 'a[href="/marketly/plugins/code/frontend-ui"]';
    const catLink = sidebar(page).locator(catSelector);
    // Expand the Plugins > Code group (innermost <details> that contains the link).
    await sidebar(page).locator("details", { has: page.locator(catSelector) }).last().locator("summary").first().click();
    const expected = Number((await catLink.innerText()).match(/(\d+)\s*$/)![1]);
    await catLink.click();
    await expect(page).toHaveURL(/\/marketly\/plugins\/code\/frontend-ui$/);
    await expect(page.getByRole("heading", { level: 1, name: "Frontend & UI Code Plugins" })).toBeVisible();
    await expect(page.getByText(/frontend engineering, React, Next\.js/).first()).toBeVisible();
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" }).first();
    for (const c of ["Marketly", "Plugins", "Code", "Frontend & UI Code"]) await expect(crumbs).toContainText(c);
    await expect(
      sidebar(page).locator('a[href="/marketly/plugins/code/frontend-ui"]').filter({ hasText: "Frontend & UI Code" }),
    ).toHaveAttribute("aria-current", "page");
    expect(await shownTotal(page)).toBe(expected);

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: "Frontend & UI Code Plugins" })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/marketly\/plugins$/);
    // History navigation after a reload re-fetches the page from the server.
    await expect(page.getByRole("heading", { level: 1, name: "All Plugins" })).toBeVisible({ timeout: 15000 });
    await page.goForward();
    await expect(page.getByRole("heading", { level: 1, name: "Frontend & UI Code Plugins" })).toBeVisible({ timeout: 15000 });
  });

  test("/discover is the full directory with tabs, all-section sidebar and consistent counts", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto("/discover");
    await expect(page.getByRole("heading", { level: 1, name: /Browse All/ })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Marketplace sections" }).getByRole("link")).toHaveCount(4);

    const total = await shownTotal(page);
    let sum = 0;
    for (const label of ["All Skills", "All MCP Servers", "All Plugins", "All Others"]) {
      const link = sidebar(page).getByRole("link", { name: new RegExp(`^${label}\\s*\\d+$`) });
      await expect(link).toBeVisible();
      sum += Number((await link.innerText()).match(/(\d+)\s*$/)![1]);
    }
    expect(sum).toBe(total);

    await page.getByRole("navigation", { name: "Marketplace sections" }).getByRole("link", { name: /^MCP Servers/ }).click();
    await expect(page).toHaveURL(/\/discover\?section=mcp$/);
    await expect(page.getByRole("heading", { level: 1, name: "All MCP Servers" })).toBeVisible();
  });

  test("the same category returns identical results on both entry points", async ({ page }) => {
    await page.goto("/marketly/plugins/code/frontend-ui");
    const marketlyTotal = await shownTotal(page);
    const marketlyFirst = await page.locator("h3").first().innerText();

    await page.goto("/discover?section=plugins&group=code&category=frontend-ui");
    await expect(page.getByRole("heading", { level: 1, name: "Frontend & UI Code Plugins" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Breadcrumb" }).first()).toContainText("Browse All");
    expect(await shownTotal(page)).toBe(marketlyTotal);
    expect(await page.locator("h3").first().innerText()).toBe(marketlyFirst);

    // Group-level view
    await page.goto("/discover?section=plugins&group=code");
    await expect(page.getByRole("heading", { level: 1, name: "Code Plugins" })).toBeVisible();
    expect(await shownTotal(page)).toBeGreaterThanOrEqual(marketlyTotal);
  });

  test("legacy and invalid URLs", async ({ page }) => {
    await page.goto("/discover?type=documentation");
    await expect(page.getByRole("heading", { level: 1, name: "Documentation Resources" })).toBeVisible();

    for (const url of ["/discover?section=nope", "/discover?section=plugins&group=languages", "/marketly/plugins/nope", "/marketly/skills/code/frontend-ui/extra"]) {
      const res = await page.goto(url);
      expect(res?.status(), url).toBe(404);
    }
  });

  test("sorting only offers metrics that exist, and pagination works", async ({ page }) => {
    await page.goto("/marketly/skills");
    // An option is disabled exactly when no listed source provides that metric.
    for (const label of ["Most Installed", "Most Popular", "Recently Updated"]) {
      const option = page.getByRole("combobox", { name: "Sort resources" }).locator("option", { hasText: label });
      const text = await option.innerText();
      if (text.includes("no reliable data yet")) await expect(option).toBeDisabled();
      else await expect(option).toBeEnabled();
    }

    await page.goto("/marketly/mcp");
    await page.getByRole("combobox", { name: "Sort resources" }).selectOption("installed");
    await expect(page).toHaveURL(/sort=installed/);

    await page.getByRole("link", { name: /Next/ }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText(/Showing 25–48 of/)).toBeVisible();
  });

  test("resource detail page shows marketplace context without claiming testing", async ({ page }) => {
    await page.goto("/marketly/skills");
    await page.getByRole("link", { name: /^Details/ }).first().click();
    await expect(page).toHaveURL(/\/marketly\/[^/]+$/);
    await expect(page.getByRole("navigation", { name: "Breadcrumb" }).first()).toContainText("Skills");
    await expect(page.getByRole("heading", { name: "Marketly categories" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Atlas Score/ })).toBeVisible();
    await expect(page.getByText(/has not installed, run or tested this resource/)).toBeVisible();
  });

  test("mobile drawer navigation and no horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/discover?section=skills");
    await page.getByRole("button", { name: /Categories & Filters/ }).click();
    const drawer = page.getByRole("dialog", { name: /Category and filter drawer/ });
    await expect(drawer).toBeVisible();
    // Skills is the active section, so its category tree is already open; expand its Code group.
    const dbSelector = 'a[href="/discover?section=skills&group=code&category=databases"]';
    const dbLink = drawer.locator(dbSelector);
    await drawer.locator("details", { has: page.locator(dbSelector) }).last().locator("summary").first().click();
    await dbLink.click();
    await expect(page).toHaveURL(/section=skills&group=code&category=databases/);
    await expect(page.getByRole("heading", { level: 1, name: "Databases Skills" })).toBeVisible();
    await expect(drawer).toBeHidden();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("dark theme renders the marketplace", async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem("atlas-theme", "dark"));
    await page.goto("/marketly/mcp");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.getByRole("heading", { level: 1, name: "All MCP Servers" })).toBeVisible();
  });

  test("security headers and cross-origin write blocking", async ({ page, request }) => {
    const res = await page.goto("/discover");
    const headers = res!.headers();
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-powered-by"]).toBeUndefined();

    const blocked = await request.post("/api/bookmarks", {
      headers: { origin: "https://evil.example", "content-type": "application/json" },
      data: { toolId: "00000000-0000-0000-0000-000000000000" },
    });
    expect(blocked.status()).toBe(403);
  });
});
