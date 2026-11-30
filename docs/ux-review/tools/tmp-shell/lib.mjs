import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/");
export const { chromium } = require("@playwright/test");
export const BASE = "http://localhost:4317";
export const OUT = "../../docs/ux-review/shots/shell";
export const VP = { desktop: [1440, 900], laptop: [1280, 720], phone: [390, 844] };
export async function open(browser, { role = "hr", vp = "desktop", prefs = null, signedOut = false, scheme = "light" } = {}) {
  const [w, h] = VP[vp];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1,
    isMobile: vp === "phone", hasTouch: vp === "phone", colorScheme: scheme });
  await ctx.addInitScript(([r, prefs, out]) => {
    try {
      localStorage.setItem("opening", "seen");
      if (!sessionStorage.getItem("__ux_seeded")) {
        if (out) localStorage.removeItem("signedIn"); else localStorage.setItem("signedIn", r);
        if (prefs) localStorage.setItem("prefs", JSON.stringify(prefs));
        sessionStorage.setItem("__ux_seeded", "1");
      }
    } catch {}
  }, [role, prefs, signedOut]);
  const page = await ctx.newPage();
  await page.goto(BASE + "/");
  await page.waitForSelector("main, h1", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(600);
  return { ctx, page };
}
export const go = async (page, hash, wait = 800) => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForTimeout(wait);
};
export const shot = (page, name, full = false) =>
  page.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 58, fullPage: full });
