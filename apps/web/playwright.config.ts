import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60000,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:3100",
    headless: true,
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
    ...(process.env.PLAYWRIGHT_EXECUTABLE_PATH
      ? { launchOptions: { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH } }
      : {}),
  },
  webServer: {
    command: "pnpm start -p 3100",
    url: "http://127.0.0.1:3100/api/health?live=1",
    reuseExistingServer: false,
    timeout: 60000,
    env: {
      ...process.env,
      AUTH_SECRET: process.env.AUTH_SECRET ?? "e2e-local-verification-secret-32chars",
      DATABASE_URL:
        process.env.DATABASE_URL ??
        "postgresql://claude_atlas:offline@127.0.0.1:59999/claude_atlas",
    },
  },
});
