import { defineConfig, devices } from "@playwright/test";

/**
 * Smoke checks against the LIVE site, in the two engines the main suite does
 * not use. Run by .github/workflows/site-scan.yml:
 *   pnpm exec playwright test -c playwright.live.config.ts
 * They read pages and press "send" on an empty form; nothing is ever
 * submitted successfully.
 */
export default defineConfig({
  testDir: "tests/live",
  fullyParallel: true,
  retries: 1,
  reporter: "list",
  use: {
    baseURL: process.env.LIVE_URL ?? "https://mubinflow.ae",
    trace: "off",
  },
  projects: [
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
  ],
});
