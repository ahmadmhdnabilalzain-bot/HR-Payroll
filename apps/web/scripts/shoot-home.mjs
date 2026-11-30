#!/usr/bin/env node
/**
 * Screenshots of Home and the People workspace per role and theme.
 *   node scripts/shoot-home.mjs <outdir> [--roles=hr,gm] [--themes=light,dark]
 *     [--views=home,people] [--sizes=desktop,phone] [--base=URL]
 * One browser, one page at a time (shared machine). Output names:
 * <view>-<role>-<size>-<theme>.png. Needs a running preview server.
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const argv = process.argv.slice(2);
const out = argv.find((a) => !a.startsWith("--")) ?? "shots";
const opt = (k, d) =>
  (argv.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`)
    .split("=")[1].split(",");
const roles = opt("roles", "hr,gm,manager,employee,it,chairman");
const themes = opt("themes", "light,dark");
const views = opt("views", "home");
const sizes = opt("sizes", "desktop,phone");
const base = opt("base", "http://localhost:4411")[0];
const SIZE = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
    isMobile: true, hasTouch: true },
};
const HASH = {
  home: "#/home", people: "#/people", decisions: "#/home/decisions",
};
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
for (const size of sizes) {
  for (const theme of themes) {
    const ctx = await browser.newContext({ ...SIZE[size],
      reducedMotion: "reduce" });
    await ctx.addInitScript(([t]) => {
      localStorage.setItem("opening", "seen");
      localStorage.setItem("prefs", JSON.stringify({ lang: null, theme: t }));
    }, [theme]);
    for (const role of roles) {
      for (const view of views) {
        const page = await ctx.newPage();
        await page.addInitScript((r) => localStorage.setItem("signedIn", r),
          role);
        await page.goto(`${base}/${HASH[view]}`);
        await page.waitForTimeout(900);
        const file = join(out, `${view}-${role}-${size}-${theme}.png`);
        await page.screenshot({ path: file, fullPage: true });
        const h = await page.evaluate(
          () => document.documentElement.scrollHeight);
        console.log(file, h);
        await page.close();
      }
    }
    await ctx.close();
  }
}
await browser.close();
