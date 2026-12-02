#!/usr/bin/env node
/**
 * Visual v2 People proof shots, one pair per route in
 * docs/design/visual-v2/shots/v2-people/routes.json:
 *   node docs/design/visual-v2/shoot-people.mjs <before|after> \
 *     --base=http://localhost:4173
 * Desktop 1440x900 light EN and phone 390x844 light EN (JPEG, quality
 * 70, viewport only, one device pixel per CSS pixel so each file stays
 * under 300 KB). The directory also gets dark EN and light AR shots.
 * Needs a running preview server of the build to shoot.
 */
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, "../../../apps/web/package.json"));
const { chromium } = require("@playwright/test");

const argv = process.argv.slice(2);
const tag = argv.find((a) => !a.startsWith("--")) ?? "after";
const base = (argv.find((a) => a.startsWith("--base=")) ??
  "--base=http://localhost:4173").split("=")[1];
const out = join(here, "shots/v2-people");
mkdirSync(out, { recursive: true });

const routes = JSON.parse(readFileSync(join(out, "routes.json"), "utf8"));
const DESK = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true,
  hasTouch: true };
const EXTRA = [
  ["people-everyone", "#/people", DESK, "dark", "en"],
  ["people-everyone", "#/people", DESK, "light", "ar"],
];
const shots = [];
for (const r of routes) {
  const slug = r.id.replace(/[^a-z0-9.-]/gi, "-");
  shots.push([`${slug}-desk-light-en`, r.hash, DESK, "light", "en"]);
  shots.push([`${slug}-phone-light-en`, r.hash, PHONE, "light", "en"]);
}
for (const [slug, hash, opts, theme, lang] of EXTRA) {
  shots.push([`${slug}-desk-${theme}-${lang}`, hash, opts, theme, lang]);
}

const browser = await chromium.launch({
  args: ["--disable-dev-shm-usage"] });
const failed = [];
for (const [name, hash, opts, theme, lang] of shots) {
  const file = join(out, `${tag}-${name}.jpg`);
  const ctx = await browser.newContext({ ...opts, reducedMotion: "reduce" });
  await ctx.addInitScript(([t, l]) => {
    localStorage.setItem("opening", "seen");
    localStorage.setItem("signedIn", "hr");
    localStorage.setItem("prefs",
      JSON.stringify({ lang: l === "en" ? null : l, theme: t }));
  }, [theme, lang]);
  const page = await ctx.newPage();
  try {
    await page.goto(`${base}/${hash}`, { waitUntil: "networkidle" });
    await page.locator("h1").first().waitFor({ timeout: 15000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: file, type: "jpeg", quality: 70 });
    if (statSync(file).size > 300 * 1024) failed.push(`${name} >300KB`);
  } catch (e) {
    failed.push(`${name}: ${String(e.message).split("\n")[0]}`);
  } finally {
    await ctx.close();
  }
}
await browser.close();
console.log(`shots: ${shots.length}, failed: ${failed.length}`);
for (const f of failed) console.log(` - ${f}`);
