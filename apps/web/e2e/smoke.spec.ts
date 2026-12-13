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
    expect(navLinks.map((l) => l.text)).toEqual(["Marketly", "Learn", "Build", "Community"]);
    expect(navLinks.map((l) => l.href)).toEqual([
      "/marketly",
      "/learn",
      "/build",
      "/community",
    ]);

    for (const item of navLinks) {
      expect(item.height, `Navbar item "${item.text}" wrapped vertically`).toBeLessThanOrEqual(44);
    }

    // Direct navigation checks (no forced dropdowns)
    await primaryNav.getByRole("link", { name: "Marketly" }).click();
    await expect(page).toHaveURL(/\/marketly$/, { timeout: 15000 });
    await expect(
      page.getByRole("heading", { name: /Discover the Tools, Resources & Technologies Shaping AI/i }),
    ).toBeVisible();

    await primaryNav.getByRole("link", { name: "Learn" }).click();
    await expect(page).toHaveURL(/\/learn$/, { timeout: 15000 });
    await expect(
      page.getByRole("navigation", { name: /Learning Hub sections/i }),
    ).toBeVisible();

    await primaryNav.getByRole("link", { name: "Build" }).click();
    await expect(page).toHaveURL(/\/build$/, { timeout: 15000 });
    await expect(
      page.getByRole("heading", { name: /Build Real Systems with Claude/i }),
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
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(18, 18, 18)");

    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.evaluate(() => localStorage.getItem("atlas-theme"))).resolves.toBe("dark");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(18, 18, 18)");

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
    await sidebar.getByRole("link", { name: /All MCP Servers/i }).click();
    await expect(page).toHaveURL(/section=mcp/, { timeout: 15000 });
    await page.waitForLoadState("networkidle");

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
    await expect(drawer.getByRole("link", { name: "Marketly" })).toBeVisible();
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
      { route: "/products/claude-code", navName: "Marketly" },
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

    // Global Search Command Overlay via click & Ctrl+K shortcut (does NOT redirect to Marketly)
    const searchTrigger = header.getByRole("button", { name: /Search Claude Atlas/i });
    await searchTrigger.click();
    const searchDialog = page.getByRole("dialog", { name: /Global Claude Atlas search/i });
    await expect(searchDialog).toBeVisible();
    const cmdInput = searchDialog.getByRole("searchbox");
    await expect(cmdInput).toBeFocused();
    await cmdInput.fill("Blender");
    await expect(searchDialog.getByText(/Creative Studio/i).first()).toBeVisible({ timeout: 10000 });
    await page.keyboard.press("Escape");
    await expect(searchDialog).toBeHidden();

    await page.keyboard.press("Control+k");
    await expect(searchDialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(searchDialog).toBeHidden();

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
    await expect(page.locator("#global-search-input")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#global-search-input")).toBeHidden();

    // Reduced-motion functional verification
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto("/learn", { waitUntil: "networkidle" });
    await expect(
      primaryNav.getByRole("link", { name: "Learn" }).getByTestId("navbar-active-indicator"),
    ).toBeVisible();
    await page.keyboard.press("Control+k");
    await expect(page.locator("#global-search-input")).toBeVisible();
  });

  test("resource detail page suppresses duplicate website/repo URLs and preserves community origin on Blender MCP", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto("/discover/cm-mcp-blender-mcp", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { name: /blender-mcp/i })).toBeVisible();
    await expect(page.getByText("Open Source").first()).toBeVisible();
    await expect(
      page.locator("main header").getByRole("link", { name: /Project Website/i }),
    ).toHaveAttribute("href", "https://www.mcp-for-blender.com/");
    await expect(
      page.locator("main header").getByRole("link", { name: /Source Repository/i }),
    ).toHaveAttribute("href", "https://github.com/ahujasid/blender-mcp");

    // Every external action link in the detail header must have a unique destination URL
    const headerExternalHrefs = await page
      .locator("main header a[target='_blank']")
      .evaluateAll((els) => els.map((el) => el.getAttribute("href")));
    expect(new Set(headerExternalHrefs).size).toBe(headerExternalHrefs.length);
  });

  test("redesign flows: Learn goal recommender, 10 Build cards, Claude Code Studio, Onboarding, AI Video & Automation", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 900 });

    // 1. Learn goal recommender
    await page.goto("/learn", { waitUntil: "networkidle" });
    const goalInput = page.getByPlaceholder(/I am a beginner|What do you want to learn/i).first();
    await goalInput.fill("I am a beginner and want to build an AI agent using Claude");
    await page.getByRole("button", { name: /Recommend Path/i }).click();
    await expect(page.getByText(/Recommended Learning Path/i)).toBeVisible({ timeout: 10000 });

    // 2. Build landing hub: 10 cards & Creative Studio prominent #2
    await page.goto("/build", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /10 Build Disciplines/i })).toBeVisible();
    await expect(page.getByText(/Featured Studio/i).first()).toBeVisible();

    // 3. Claude Code Studio: hero, 3 courses, 10-stage workflow visualizer
    await page.goto("/build/claude-code", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", { name: /Build Anything with Claude Code/i }),
    ).toBeVisible();
    await expect(page.getByText(/Course 1: Claude Code Fundamentals/i)).toBeVisible();
    await expect(page.getByText(/Course 2: Practical Claude Code Development/i)).toBeVisible();
    await expect(page.getByText(/Course 3: Production Engineering with Claude Code/i)).toBeVisible();
    await expect(page.getByText(/Workflow A: Build a Web Application/i)).toBeVisible();

    // 4. New to Claude? onboarding without login
    await page.getByRole("button", { name: /Build AI Agents/i }).click();
    await page.getByRole("button", { name: /Total beginner/i }).click();
    await expect(page.getByText(/Open AI Agent Studio/i)).toBeVisible();

    // 5. Creative Studio AI Video Generation & Automation Studio
    await page.goto("/creative-studio/ai-video-generation", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", { name: "AI Video Generation", exact: true }),
    ).toBeVisible();

    await page.goto("/build/automation", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", { name: /Claude Automation Blueprints & Workflow Engineering/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/Automate customer support triage and cited reply drafting using Claude and n8n/i).first(),
    ).toBeVisible();

    // 6. Clicking an automation opens its dedicated detail page (not Marketly directly)
    await page.getByRole("link", { name: /n8n Workflows/i }).first().click();
    await page.waitForURL("**/build/automation/n8n-workflows");
    await expect(page.getByRole("heading", { name: "n8n Workflows", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /Back to Automated Studio/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /View in Marketly/i }).first()).toBeVisible();
    await page.getByRole("button", { name: /Generate Build Instructions with Claude/i }).click();
    await expect(page.getByText(/Tailored Claude Build Prompt/i)).toBeVisible();
  });

  test("Marketly homepage: hero, 3 supporting sections, unified two-panel search w/ scroll lock & below-fold discovery", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto("/marketly", { waitUntil: "networkidle" });

    // Hero, supporting text, sub-navigation & 3 supporting sections
    await expect(
      page.getByRole("heading", { name: /Discover the Tools, Resources & Technologies Shaping AI/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/Explore curated AI tools, Skills, MCP servers, plugins, connectors/i),
    ).toBeVisible();
    const marketlySubNav = page.getByRole("navigation", { name: /Marketly sections/i });
    await expect(marketlySubNav).toBeVisible();
    for (const label of ["Discover", "Browse", "Collections"]) {
      await expect(marketlySubNav.getByRole("link", { name: label, exact: true })).toBeVisible();
    }
    const marketlyBreadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(marketlyBreadcrumb).toContainText(/Home.*Marketly.*Discover/);
    await expect(page.getByText(/Discover AI Tools/i).first()).toBeVisible();
    await expect(page.getByText(/Build with Claude/i).first()).toBeVisible();
    await expect(page.getByText(/Explore What's Trending/i).first()).toBeVisible();

    // Below-fold sections
    await expect(page.getByRole("heading", { name: /Featured Resources/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Popular Resources/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Recently Added/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Popular Categories/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Continue Exploring Claude Atlas/i })).toBeVisible();

    // Recently Added filter tab
    await page.getByRole("tab", { name: "Skills" }).click();
    await expect(page.getByRole("tab", { name: "Skills" })).toHaveAttribute("aria-selected", "true");

    // Scroll down page, then open search overlay and verify background scroll lock + restoration
    await page.evaluate(() => window.scrollTo(0, 320));

    const heroSearchInput = page.getByRole("searchbox", {
      name: /Search Skills, MCP servers, plugins, connectors and AI tools/i,
    });
    await heroSearchInput.click();

    const searchDialog = page.getByRole("dialog", { name: /Global Claude Atlas search/i });
    await expect(searchDialog).toBeVisible();
    await expect(page.locator("body")).toHaveCSS("position", "fixed");

    const resultsScroll = searchDialog.getByTestId("global-search-results-scroll");
    await expect(resultsScroll).toHaveCSS("overflow-y", "auto");
    await expect(resultsScroll).toHaveCSS("overscroll-behavior", "contain");

    // Default popular groups + right-side preview panel visible
    const cmdInput = searchDialog.getByRole("searchbox");
    await expect(cmdInput).toBeFocused();
    await expect(searchDialog.getByRole("button", { name: /^Open /i })).toBeVisible({ timeout: 10000 });

    // Keyboard navigation updates selection & Escape closes cleanly + restores scroll
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Escape");
    await expect(searchDialog).toBeHidden();
    await expect(page.locator("body")).not.toHaveCSS("position", "fixed");

    // Mobile 320px check on /marketly: zero horizontal overflow
    await page.setViewportSize({ width: 320, height: 700 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(2);
  });

  test("Content Discovery, Blog, Community Pulse, Trust pages, and SEO endpoints work cleanly", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1366, height: 900 });

    // 1. Intent-aware video/content search
    await page.goto(
      "/videos/search?q=I+want+to+build+an+AI+coding+agent+that+understands+my+GitHub+repository",
      { waitUntil: "networkidle" },
    );
    await expect(
      page.getByRole("heading", { name: /Plugins, Skills, MCP, Docs/i }),
    ).toBeVisible();

    // 2. Blog homepage (nested under Learn), category & article detail with TOC + JSON-LD
    await page.goto("/blog", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", { name: /AI News, Engineering Briefings/i }),
    ).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText(
      /Home.*Learn.*AI News & Blog/,
    );
    await expect(page.getByRole("link", { name: "Back to Learn" })).toHaveAttribute("href", "/learn");
    await expect(page.getByRole("navigation", { name: /Learning Hub sections/i })).toBeVisible();

    await page.goto("/blog/how-mcp-standardizes-ai-tool-integrations", {
      waitUntil: "networkidle",
    });
    await expect(
      page.getByRole("heading", { name: /Table of Contents/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Source References/i }),
    ).toBeVisible();

    // 3. Community Pulse
    await page.goto("/community/pulse", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /AI Community Pulse/i })).toBeVisible();
    await page.getByRole("tab", { name: "Reddit" }).click();
    await expect(page.getByRole("tab", { name: "Reddit" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    // 4. Trust & GEO pages
    for (const p of ["/about", "/editorial-policy", "/methodology", "/verification-policy"]) {
      const resp = await page.goto(p, { waitUntil: "networkidle" });
      expect(resp?.status()).toBe(200);
    }

    // 5. Traditional SEO: robots.txt & sitemap.xml
    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain("Disallow: /admin");

    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const smText = await sitemapRes.text();
    expect(smText).toContain("/blog/how-mcp-standardizes-ai-tool-integrations");
    expect(smText).not.toContain("/admin");
  });

  test("Resource detail enrichment & Interactive Creative Studio workflows work end-to-end", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 900 });

    // 1. Rich Resource Detail sections (Overview, Compatibility Matrix w/ Unknown, Security, Limitations)
    await page.goto("/discover/cm-mcp-blender-mcp", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /^Overview$/i })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Platform Compatibility Matrix/i }),
    ).toBeVisible();
    await expect(page.getByText(/Unknown \/ Not verified/i).first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Permissions & Security Considerations/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Limitations & Troubleshooting/i }),
    ).toBeVisible();

    // 2. Clickable Beginner/Intermediate/Advanced workflow cards on AI Video Generation
    await page.goto("/creative-studio/ai-video-generation", { waitUntil: "networkidle" });
    const beginnerCard = page.getByRole("link", {
      name: /60-Second Concept-to-Video Explainer/i,
    });
    await expect(beginnerCard).toBeVisible();
    await beginnerCard.click();
    await expect(page).toHaveURL(
      /\/creative-studio\/ai-video-generation\/workflows\/60-second-concept-to-video-explainer$/,
      { timeout: 15000 },
    );

    // 3. Interactive step navigation & completion toggle without login
    await expect(page.getByRole("heading", { name: /Select a Topic/i })).toBeVisible();
    await page.getByRole("button", { name: /Mark Step Complete/i }).click();
    await expect(page.getByText(/1 of 10 steps completed/i)).toBeVisible();
    await page.getByRole("button", { name: /Next Step/i }).click();
    await expect(page.getByRole("heading", { name: /Define the Target Audience/i })).toBeVisible();

    // 4. Invalid workflow slug renders Next.js notFound() boundary
    await page.goto(
      "/creative-studio/ai-video-generation/workflows/nonexistent-workflow-xyz",
      { waitUntil: "networkidle" },
    );
    await expect(page.getByText(/404|could not be found/i).first()).toBeVisible();
  });

  test("Automated Studio: all 11 automations open dedicated blueprint pages with workflows, Marketly tool links, Claude prompts, and responsive layout", async ({
    page,
  }) => {
    const slugs = [
      "n8n-workflows",
      "api-automation",
      "webhooks",
      "browser-automation",
      "email-automation",
      "document-processing",
      "business-process-automation",
      "multi-agent-automation",
      "scheduled-jobs",
      "data-synchronisation",
      "human-in-the-loop",
    ];

    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // Legacy /automation/[slug] redirects blueprint slugs to /build/automation/[slug]
    await page.goto("/automation/webhooks", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/build\/automation\/webhooks$/);

    // Visit every single one of the 11 dedicated automation detail pages
    for (const slug of slugs) {
      const res = await page.goto(`/build/automation/${slug}`, { waitUntil: "domcontentloaded" });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("link", { name: /Back to Automated Studio/i })).toBeVisible();
      await expect(page.getByRole("link", { name: /View in Marketly/i }).first()).toBeVisible();
      await expect(page.getByRole("button", { name: /Generate Build Instructions with Claude/i })).toBeVisible();
    }

    // Mobile responsive check (375px) on /build/automation and detail page
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/build/automation", { waitUntil: "networkidle" });
    const studioOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(studioOverflow).toBe(false);

    await page.goto("/build/automation/n8n-workflows", { waitUntil: "networkidle" });
    const detailOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(detailOverflow).toBe(false);
    expect(pageErrors).toEqual([]);
  });

  test("AI Assistant: /assistant loads cleanly without chunk/MIME errors, navbar & floating droplet-star widget work across pages & themes", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const badAssetResponses: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      const url = res.url();
      if (url.includes("/_next/static/chunks/")) {
        const ct = res.headers()["content-type"] ?? "";
        if (res.status() !== 200 || !ct.includes("javascript")) {
          badAssetResponses.push(`${res.status()} ${ct} ${url}`);
        }
      }
    });

    // 1. Desktop navbar Assistant entry + floating widget across pages
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto("/learn", { waitUntil: "networkidle" });

    const navAssistantLink = page.getByRole("link", { name: "AI Assistant", exact: true });
    await expect(navAssistantLink).toBeVisible();
    await expect(navAssistantLink.locator("svg")).toBeVisible();

    const floatingBtn = page.getByRole("button", { name: "Open Claude Atlas AI Assistant" });
    await expect(floatingBtn).toBeVisible();
    await expect(floatingBtn.locator(".atlas-droplet-star-core")).toBeVisible();

    // Open floating assistant panel from /learn
    await floatingBtn.click();
    const dialog = page.getByRole("dialog", { name: "Claude Atlas AI Assistant" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Ask About Claude, MCP, Agents, APIs & Tutorials/i)).toBeVisible();

    // Submit query without external API key -> honest 503 backend offline message + Retry button
    await dialog
      .getByRole("textbox", { name: "Ask the Claude Atlas AI Assistant" })
      .fill("How does MCP work with Claude Code?");
    await dialog.getByRole("button", { name: "Ask Atlas" }).click();
    await expect(dialog.getByText(/GenAI Backend Offline or Unconfigured/i)).toBeVisible({ timeout: 10000 });
    await expect(dialog.getByRole("button", { name: /Retry Query/i })).toBeVisible();

    // Close via Escape
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // 2. Navigate to dedicated /assistant page directly via navbar
    await navAssistantLink.click();
    await expect(page).toHaveURL(/\/assistant$/);
    await expect(
      page.getByRole("heading", { name: /Ask Claude Atlas with Citation Verification/i }),
    ).toBeVisible();
    // Floating button hides when already on /assistant
    await expect(floatingBtn).toBeHidden();

    // Verify Dark + Light theme parity and mobile responsiveness
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/assistant", { waitUntil: "networkidle" });
    const assistantOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(assistantOverflow).toBe(false);
    expect(badAssetResponses).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
