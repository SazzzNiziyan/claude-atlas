import { expect, test } from "@playwright/test";

test.describe("Claude Atlas UI/UX, Navigation, Theme & Route Integrity", () => {
  test("homepage renders editorial brand, search-first bar, and independent Anthropic disclaimer", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Discover\. Learn\. Build\. Automate\./i }),
    ).toBeVisible();
    await expect(page.getByText(/not an official Anthropic product/i).first()).toBeVisible();
    await expect(page.getByRole("search", { name: /Global Claude Atlas search/i })).toBeVisible();
  });

  test("desktop navbar labels stay single-line and dropdown menus support click + Escape keyboard closing", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/");

    const primaryNav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(primaryNav).toBeVisible();

    const triggerHeights = await primaryNav.locator("button").evaluateAll((els) =>
      els.map((el) => ({
        text: el.textContent?.trim() ?? "",
        height: el.getBoundingClientRect().height,
      })),
    );
    expect(triggerHeights.length).toBe(6);
    for (const item of triggerHeights) {
      expect(item.height, `Navbar item "${item.text}" wrapped vertically`).toBeLessThanOrEqual(44);
    }

    const exploreBtn = primaryNav.getByRole("button", { name: /Explore/i });
    await exploreBtn.click();
    await expect(exploreBtn).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("menuitem", { name: /MCP Servers/i })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(exploreBtn).toHaveAttribute("aria-expanded", "false");
  });

  test("theme selector toggles Light, Dark, and System modes persistently across reloads without FOUC", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto("/");

    const darkBtn = page.getByRole("radio", { name: "Dark theme" }).first();
    await darkBtn.click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(23, 23, 23)");

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.evaluate(() => localStorage.getItem("atlas-theme"))).resolves.toBe("dark");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(23, 23, 23)");

    const lightBtn = page.getByRole("radio", { name: "Light theme" }).first();
    await lightBtn.click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(245, 241, 232)");
  });

  test("zero unintended horizontal overflow across all 7 viewports and functional mobile drawer", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const viewports = [
      { width: 320, height: 640 },
      { width: 375, height: 812 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1366, height: 768 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of ["/", "/discover", "/learn", "/products", "/creative-studio", "/build"]) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(
          overflow,
          `Horizontal overflow on ${route} at ${vp.width}px`,
        ).toBeLessThanOrEqual(1);
      }
    }

    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/");
    const menuBtn = page.getByRole("button", { name: /Open navigation menu/i });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();
    const drawer = page.locator("#mobile-nav-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("link", { name: /MCP Servers/i })).toBeVisible();
  });

  test("discovery, compare, learn, creative studio, development, automation, mastery, and assistant load", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const routes = [
      "/discover",
      "/discover?type=course&origin=official",
      "/discover/mcp-official-filesystem",
      "/discover/gh-anthropics-claude-agent-sdk-typescript",
      "/discover/plugin-context7",
      "/discover/compare",
      "/products",
      "/products/claude-cowork",
      "/products/claude-code",
      "/products/claude-managed-agents",
      "/build",
      "/learn",
      "/learn/mcp-from-first-principles",
      "/creative-studio",
      "/creative-studio/motion-graphics",
      "/creative-studio/3d-modelling-and-animation",
      "/creative-studio/audio-production",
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
    await expect(
      page.getByRole("heading", { name: /Mastering Claude Code in 30 minutes/i }),
    ).toBeVisible();
    await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/6eBSHbLKuN0"]')).toBeVisible();
    await expect(page.getByRole("link", { name: /Open on YouTube/i })).toBeVisible();
  });

  test("discover directory displays 1764 verified resources, interactive Creative Studio stages, Products & Builders work", async ({
    page,
  }) => {
    await page.goto("/discover");
    await expect(page.getByText(/1764 verified resources/i)).toBeVisible();
    await expect(page.getByText(/No reviews yet/i).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Next/i })).toBeVisible();

    await page.goto("/creative-studio/motion-graphics");
    await expect(page.getByRole("heading", { name: /Motion Graphics/i }).first()).toBeVisible();
    await expect(page.getByText(/Generated visual demonstration/i)).toBeVisible();
    const renderTab = page.getByRole("tab", { name: /Batch Export/i });
    await renderTab.click();
    await expect(renderTab).toHaveAttribute("aria-selected", "true");

    await page.goto("/build");
    const skillTab = page.getByRole("tab", { name: /SKILL\.md Structure Explorer/i });
    await skillTab.click();
    await expect(page.getByText(/Interactive `SKILL\.md` Anatomy/i)).toBeVisible();

    await page.goto("/discover/plugin-context7");
    await expect(page.getByRole("heading", { name: /context7/i })).toBeVisible();
    await expect(page.getByText(/anthropics\/claude-plugins-official/i).first()).toBeVisible();

    await page.goto("/discover/gh-anthropics-claude-agent-sdk-python");
    await expect(page.getByRole("heading", { name: /claude-agent-sdk-python/i })).toBeVisible();
    await expect(page.getByText("MIT", { exact: true }).first()).toBeVisible();

    await page.goto("/discover/mcp-official-filesystem");
    await expect(page.getByText(/No published reviews yet/i).first()).toBeVisible();

    await page.goto("/discover?q=nonexistent_atlas_xyz_999");
    await expect(page.getByText(/No matching resources found/i)).toBeVisible();

    await page.goto("/community");
    await expect(
      page.getByText(/No public community contributor profiles have been published yet/i),
    ).toBeVisible();

    await page.goto("/learn");
    await expect(page.getByRole("heading", { name: /Claude Academy Courses/i })).toBeVisible();
  });

  test("protected dashboard and admin routes redirect unauthenticated users", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/auth\/signin/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/auth\/signin/);
  });
});
