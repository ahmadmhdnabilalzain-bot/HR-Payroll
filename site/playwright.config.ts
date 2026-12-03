import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

// Cloud sessions ship Chromium here; elsewhere Playwright finds its own.
const local = "/opt/pw-browsers/chromium";
const PORT = 4398;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "off",
    launchOptions: existsSync(local) ? { executablePath: local } : {},
  },
  webServer: {
    command: `node scripts/serve-dist.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
  },
});
