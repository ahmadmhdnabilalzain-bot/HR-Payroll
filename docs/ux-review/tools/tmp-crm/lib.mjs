import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
export const OUT = "../../docs/ux-review/shots/crm";
export async function open(w, h, role = "hr", phone = false) {
  const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h },
    deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
  await ctx.addInitScript(([r]) => {
    try { localStorage.setItem("opening", "seen");
      if (!sessionStorage.getItem("__ux_seeded")) {
        localStorage.setItem("signedIn", r);
        sessionStorage.setItem("__ux_seeded", "1"); } } catch {}
  }, [role]);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("PAGEERR", String(e).slice(0, 200)));
  await page.goto("http://localhost:4317/");
  await page.waitForSelector("main, h1", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(600);
  return { browser, page };
}
export const go = async (page, hash, ms = 800) => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForTimeout(ms);
};
export const shot = (page, name, full = false) => page.screenshot({
  path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 58, fullPage: full });
