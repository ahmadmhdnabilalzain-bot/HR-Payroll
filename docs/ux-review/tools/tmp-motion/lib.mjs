import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/");
export const { chromium } = require("@playwright/test");
export const BASE = "http://localhost:4317";
export async function open(opts = {}) {
  const browser = await chromium.launch({ args: ["--disable-dev-shm-usage", ...(opts.args || [])] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1,
    reducedMotion: opts.reduced ? "reduce" : "no-preference", colorScheme: "light" });
  await ctx.addInitScript(([r, seen]) => { try {
    if (seen) localStorage.setItem("opening", "seen");
    if (!sessionStorage.getItem("__ux_seeded")) { localStorage.setItem("signedIn", r); sessionStorage.setItem("__ux_seeded", "1"); }
  } catch {} }, [opts.role || "hr", opts.seen !== false]);
  if (opts.init) await ctx.addInitScript(opts.init);
  const page = await ctx.newPage();
  const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  if (!opts.nogoto) { await page.goto(BASE + "/"); await page.waitForSelector("main h1", { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(800); }
  return { browser, ctx, page, errors };
}
