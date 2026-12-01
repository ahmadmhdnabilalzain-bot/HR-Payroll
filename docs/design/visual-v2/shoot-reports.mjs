#!/usr/bin/env node
/**
 * Visual v2, Reports: before and after proof shots per page.
 *   node docs/design/visual-v2/shoot-reports.mjs <before|after> \
 *     --base=URL [--only=slug,slug] [--theme=light|dark] [--lang=en|ar]
 *     [--size=desk|phone|both] [--out=DIR]
 * Reads reports-routes.json (slug, role, hash). Writes JPEGs to
 * shots/v2-reports/<tag>-<slug>-<size>-<theme>-<lang>.jpg, each under
 * 300 KB (quality steps down until it fits). Needs a running preview
 * server of the build to shoot.
 */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, "../../../apps/web/package.json"));
const { chromium } = require("@playwright/test");

const argv = process.argv.slice(2);
const arg = (k, d) => (argv.find((a) => a.startsWith(`--${k}=`)) ??
  `--${k}=${d}`).split("=").slice(1).join("=");
const tag = argv.find((a) => !a.startsWith("--")) ?? "after";
const base = arg("base", "http://localhost:4611");
const only = arg("only", "").split(",").filter(Boolean);
const theme = arg("theme", "light");
const lang = arg("lang", "en");
const size = arg("size", "both");
const out = arg("out", join(here, "shots", "v2-reports"));
mkdirSync(out, { recursive: true });

const DESK = { viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1 };
const PHONE = { viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const routes = JSON.parse(readFileSync(join(here,
  "reports-routes.json"), "utf8"));
const sizes = size === "both" ? ["desk", "phone"] : [size];

const browser = await chromium.launch({
  args: ["--disable-dev-shm-usage"] });
for (const r of routes) {
  if (only.length > 0 && !only.includes(r.slug)) continue;
  for (const sz of sizes) {
    const id = `${tag}-${r.slug}-${sz}-${theme}-${lang}`;
    const ctx = await browser.newContext({
      ...(sz === "desk" ? DESK : PHONE), reducedMotion: "reduce" });
    await ctx.addInitScript(([t, l, role]) => {
      localStorage.setItem("opening", "seen");
      localStorage.setItem("signedIn", role);
      localStorage.setItem("prefs", JSON.stringify({ lang: l === "en"
        ? null : l, theme: t }));
    }, [theme, lang, r.role]);
    const page = await ctx.newPage();
    await page.goto(`${base}/${r.hash}`);
    await page.waitForTimeout(1500);
    const file = join(out, `${id}.jpg`);
    let quality = 80;
    for (;;) {
      await page.screenshot({ path: file, type: "jpeg", quality });
      const kb = Math.round(statSync(file).size / 1024);
      if (kb < 300 || quality <= 40) {
        console.log(file, kb, "KB", `q${quality}`);
        break;
      }
      quality -= 10;
    }
    await ctx.close();
  }
}
await browser.close();
