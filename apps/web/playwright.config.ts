import { defineConfig } from "@playwright/test";

/**
 * Chromium only (the preinstalled browser; downloads are disabled).
 * The phone project is a 360 px Chromium viewport, not a WebKit preset.
 * Every spec starts signed in as HR (`signedIn=hr`, demo/sign-in.ts)
 * with the opening already seen (it plays once, at the first load);
 * e2e/opening.spec.ts clears both, signs in, and plays it.
 */
/** E2E_BASE_URL: test an already running preview (no build, no server). */
const BASE = process.env["E2E_BASE_URL"];
const DEFAULT = "http://localhost:4173";

/**
 * One worker by default: a 16 GB machine shared with other agents
 * cannot hold more browsers (the last full run lost 14 to the kernel's
 * out-of-memory kill). E2E_WORKERS or --workers raises it. The named
 * shards (`pnpm e2e:shard`, scripts/e2e-shards.mjs) run one group at a
 * time against one preview server.
 */
const WORKERS = Number(process.env["E2E_WORKERS"] ?? "1");

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: WORKERS,
  reporter: "list",
  use: {
    baseURL: BASE ?? DEFAULT,
    storageState: { cookies: [], origins: [{ origin: BASE ?? DEFAULT,
      localStorage: [{ name: "opening", value: "seen" },
        { name: "signedIn", value: "hr" }] }] },
    browserName: "chromium",
    trace: "off",
    // /dev/shm is small on shared machines: a full one crashes tabs.
    launchOptions: { args: ["--disable-dev-shm-usage"] },
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { viewport: { width: 360, height: 740 } } },
  ],
  ...(BASE !== undefined ? {} : { webServer: {
    command: "pnpm exec vite build && pnpm exec vite preview --port 4173",
    url: DEFAULT,
    // E2E_REUSE=1: use a server that already answers on 4173.
    reuseExistingServer: process.env["E2E_REUSE"] === "1",
    timeout: 120000,
  } }),
});
