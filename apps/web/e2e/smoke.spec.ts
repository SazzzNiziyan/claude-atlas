import { expect, test } from "@playwright/test";

test.describe("Claude Atlas UI/UX, 4-Link Navigation, Near-Black Theme & Catalogue", () => {
  test("homepage renders editorial brand, search-first form targeting /discover, and Anthropic disclaimer", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Discover\. Learn\. Build\. Automate\./i }),
    ).toBeVisible();
    await expect(page.getByText(/not an official Anthropic product/i).first()).toBeVisible();
    const heroSearch = page.getByRole("search", { name: /Global Claude Atlas search/i });
    await expect(heroSearch).toBeVisible();
    await expect(heroSearch).toHaveAttribute("action", "/discover");
  });

  test("desktop navbar uses 4 single-line direct primary links that navigate without dropdown blockers", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/");

    const primaryNav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(primaryNav).toBeVisible();

    const navLinks = await primaryNav.locator("a").evaluateAll((els) =>
      els.map((el) => ({
        text: el.textContent?.trim() ?? "",
        href: el.getAttribute("href"),
        height: el.getBoundingClientRect().height,
      })),
    );
    expect(navLinks.map((l) => l.text)).toEqual(["Discover", "Learn", "Build", "Community"]);
    expect(navLinks.map((l) => l.href)).toEqual([
      "/discover",
      "/learn",
      "/development",
      "/community",
    ]);

    for (const item of navLinks) {
      expect(item.height, `Navbar item "${item.text}" wrapped vertically`).toBeLessThanOrEqual(44);
    }

    // Direct navigation checks (no forced dropdowns)
    await primaryNav.getByRole("link", { name: "Discover" }).click();
    await expect(page).toHaveURL(/\/discover$/, { timeout: 15000 });
    await expect(
      page.getByRole("heading", { name: /Claude Ecosystem Catalogue/i }),
    ).toBeVisible();

    await primaryNav.getByRole("link", { name: "Learn" }).click();
    await expect(page).toHaveURL(/\/learn$/, { timeout: 15000 });
    await expect(
      page.getByRole("navigation", { name: /Learning Hub sections/i }),
    ).toBeVisible();

    await primaryNav.getByRole("link", { name: "Build" }).click();
    await expect(page).toHaveURL(/\/development$/, { timeout: 15000 });
    await expect(
      page.getByRole("navigation", { name: /Engineering & Build sections/i }),
    ).toBeVisible();

    await primaryNav.getByRole("link", { name: "Community" }).click();
    await expect(page).toHaveURL(/\/community$/, { timeout: 15000 });
    await expect(
      page.getByRole("navigation", { name: /Community & Marketplace sections/i }),
    ).toBeVisible();
  });

  test("theme selector toggles Light and near-black Dark modes persistently without FOUC", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto("/");

    const darkBtn = page.getByRole("radio", { name: "Dark theme" }).first();
    await darkBtn.click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(17, 17, 17)");

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.evaluate(() => localStorage.getItem("atlas-theme"))).resolves.toBe("dark");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(17, 17, 17)");

    const lightBtn = page.getByRole("radio", { name: "Light theme" }).first();
    await lightBtn.click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(245, 241, 232)");
  });

  test("3-zone Marketplace catalogue supports sidebar category filtering, debounced search, grid/list view, and InstallationPanel", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto("/discover", { waitUntil: "networkidle" });

    const sidebar = page.getByRole("complementary", { name: /Catalogue category sidebar/i });
    await expect(sidebar).toBeVisible();
    await sidebar.getByRole("link", { name: /MCP Servers/i }).click();
    await expect(page).toHaveURL(/type=mcp/, { timeout: 15000 });

    const searchInput = page.locator("#catalog-search-input");
    await searchInput.fill("GitHub");
    await expect(page).toHaveURL(/q=GitHub/, { timeout: 15000 });

    await page.getByRole("button", { name: "List view" }).click();
    await expect(page.getByRole("button", { name: "List view" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "Grid view" }).click();

    await page.getByRole("button", { name: "Clear search query" }).click();
    await expect(searchInput).toHaveValue("");

    // Navigate into an MCP resource detail page and check InstallationPanel & Provenance
    const firstDetailLink = page.getByRole("link", { name: /Details/i }).first();
    await firstDetailLink.click();
    await expect(page).toHaveURL(/\/discover\/.+/, { timeout: 15000 });
    await expect(page.getByText(/Provenance & Metadata/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Surface Compatibility/i).first()).toBeVisible({ timeout: 15000 });
  });

  test("zero unintended horizontal overflow across 8 viewports (320px-1920px) and mobile drawer accordions", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const viewports = [
      { width: 320, height: 640 },
      { width: 375, height: 812 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1366, height: 768 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
    ];
    const routes = [
      "/",
      "/discover",
      "/learn",
      "/videos",
      "/development",
      "/creative-studio/motion-graphics",
      "/community",
    ];

    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of routes) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(
          overflow,
          `Horizontal overflow of ${overflow}px on ${route} at ${vp.width}px`,
        ).toBeLessThanOrEqual(2);
      }
    }

    // Mobile drawer check at 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const toggleBtn = page.getByRole("button", { name: /Open navigation menu/i });
    await toggleBtn.click();
    const drawer = page.locator("#mobile-nav-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("link", { name: "Discover" })).toBeVisible();
    await drawer.getByRole("button", { name: /Expand Learn subsections/i }).click();
    await expect(drawer.getByRole("link", { name: /YouTube Learning Hub/i })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    expect(consoleErrors).toEqual([]);
  });

  test("honest empty states, /learn Videos subsection, and RBAC redirects work properly", async ({
    page,
  }) => {
    await page.goto("/discover?q=nonexistent_atlas_xyz_999");
    await expect(page.getByText(/No matching resources found/i)).toBeVisible();

    await page.goto("/community");
    await expect(
      page.getByText(/No public community contributor profiles have been published yet/i),
    ).toBeVisible();

    await page.goto("/learn");
    await expect(page.getByRole("heading", { name: /Claude Academy Courses/i })).toBeVisible();
    await page
      .getByRole("navigation", { name: /Learning Hub sections/i })
      .getByRole("link", { name: /YouTube Learning Hub/i })
      .click();
    await expect(page).toHaveURL(/\/videos$/, { timeout: 15000 });

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/auth\/signin/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/auth\/signin/);
  });

  test("premium navbar interactions: animated indicator on nested routes, Ctrl+K expanding search, scroll compactness, mobile close-on-navigate & reduced motion", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/", { waitUntil: "networkidle" });

    const header = page.locator("header").first();
    const primaryNav = page.getByRole("navigation", { name: "Primary navigation" });

    // Nested route active indicator checks
    for (const check of [
      { route: "/products/claude-code", navName: "Discover" },
      { route: "/videos/topics", navName: "Learn" },
      { route: "/creative-studio/motion-graphics", navName: "Build" },
      { route: "/marketplace", navName: "Community" },
    ]) {
      await page.goto(check.route, { waitUntil: "networkidle" });
      const activeLink = primaryNav.getByRole("link", { name: check.navName });
      await expect(activeLink).toHaveAttribute("aria-current", "page");
      await expect(activeLink.getByTestId("navbar-active-indicator")).toBeVisible();
    }

    // Scroll-responsive subtle height/elevation transition
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(header).toHaveAttribute("data-scrolled", "false");
    await page.evaluate(() => window.scrollTo(0, 260));
    await expect(header).toHaveAttribute("data-scrolled", "true");
    const overflowOnExpandScroll = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflowOnExpandScroll).toBeLessThanOrEqual(2);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(header).toHaveAttribute("data-scrolled", "false");

    // Expandable search via click + close button + Ctrl+K shortcut -> /discover?q=MCP
    const searchTrigger = header.getByRole("button", { name: /Search Claude Atlas/i });
    await searchTrigger.click();
    const navSearchInput = page.locator("#navbar-search-input");
    await expect(navSearchInput).toBeVisible();
    await expect(navSearchInput).toBeFocused();
    await page.getByRole("button", { name: /Close search/i }).click();
    await expect(navSearchInput).toBeHidden();

    await page.keyboard.press("Control+k");
    await expect(navSearchInput).toBeVisible();
    await expect(navSearchInput).toBeFocused();
    await navSearchInput.fill("MCP");
    await navSearchInput.press("Enter");
    await expect(page).toHaveURL(/\/discover\?q=MCP/, { timeout: 15000 });
    await expect(navSearchInput).toBeHidden();

    // Mobile drawer auto-close on navigation & mobile search at 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Open navigation menu/i }).click();
    const drawer = page.locator("#mobile-nav-drawer");
    await expect(drawer).toBeVisible();
    await drawer.getByRole("button", { name: /Expand Learn subsections/i }).click();
    await drawer.getByRole("link", { name: /YouTube Learning Hub/i }).click();
    await expect(page).toHaveURL(/\/videos$/, { timeout: 15000 });
    await expect(drawer).toBeHidden();

    await header.getByRole("button", { name: /Search Claude Atlas/i }).click();
    await expect(page.locator("#navbar-search-input")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#navbar-search-input")).toBeHidden();

    // Reduced-motion functional verification
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto("/learn", { waitUntil: "networkidle" });
    await expect(
      primaryNav.getByRole("link", { name: "Learn" }).getByTestId("navbar-active-indicator"),
    ).toBeVisible();
    await page.keyboard.press("Control+k");
    await expect(page.locator("#navbar-search-input")).toBeVisible();
  });

  test("resource detail page suppresses duplicate website/repo URLs and preserves community origin on Blender MCP", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto("/discover/cm-mcp-blender-mcp", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { name: /blender-mcp/i })).toBeVisible();
    await expect(page.getByText("Open Source").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Project Website/i })).toHaveAttribute(
      "href",
      "https://www.mcp-for-blender.com/",
    );
    await expect(page.getByRole("link", { name: /Source Repository/i })).toHaveAttribute(
      "href",
      "https://github.com/ahujasid/blender-mcp",
    );

    // Every external action link in the detail header must have a unique destination URL
    const headerExternalHrefs = await page
      .locator("main header a[target='_blank']")
      .evaluateAll((els) => els.map((el) => el.getAttribute("href")));
    expect(new Set(headerExternalHrefs).size).toBe(headerExternalHrefs.length);
  });
});
