#!/usr/bin/env node
/**
 * Visual v2 proof shots for the template pages: the people list, the
 * loans list, an empty filtered list, a person record, a loan record and
 * the company setup page.
 *   node docs/design/visual-v2/shoot-templates.mjs <before|after> --base=URL
 * Signed in as HR. JPEG at quality 80 (70 when a file would exceed
 * 300 KB). Desktop 1440x900 at DPR 2 (first screen); phone 390x844 at
 * DPR 2. Needs a running preview server of the build to shoot.
 * Output: docs/design/visual-v2/shots/v2-templates/.
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, "../../../apps/web/package.json"));
const { chromium } = require("@playwright/test");

const argv = process.argv.slice(2);
const tag = argv.find((a) => !a.startsWith("--")) ?? "after";
const base = (argv.find((a) => a.startsWith("--base=")) ??
  "--base=http://localhost:4611").split("=")[1];
const out = join(here, "shots", "v2-templates");
mkdirSync(out, { recursive: true });

const MAX_BYTES = 300 * 1024;
const DESK = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
  isMobile: true, hasTouch: true };

/* A search with no match: the FilterList empty state (role=status). */
const NO_MATCH = "zz-no-match";
async function searchNoMatch(page) {
  const box = page.locator("input[type=search]").first();
  await box.fill(NO_MATCH);
  await page.waitForTimeout(400);
}

/* name, page, hash, size, theme, language, prepare */
const SHOTS = [
  ["peoplelist", "#/people", "desk", "light", "en"],
  ["loanslist", "#/pay-run/loans", "desk", "light", "en"],
  ["emptylist", "#/people", "desk", "light", "en", searchNoMatch],
  ["personrecord", "#/people/emp-001", "desk", "light", "en"],
  ["loanrecord", "#/pay-run/loans/LN-2041", "desk", "light", "en"],
  ["setupcompany", "#/setup/rules/company", "desk", "light", "en"],
  ["peoplelist", "#/people", "phone", "light", "en"],
  ["loanslist", "#/pay-run/loans", "phone", "light", "en"],
  ["emptylist", "#/people", "phone", "light", "en", searchNoMatch],
  ["personrecord", "#/people/emp-001", "phone", "light", "en"],
  ["loanrecord", "#/pay-run/loans/LN-2041", "phone", "light", "en"],
  ["setupcompany", "#/setup/rules/company", "phone", "light", "en"],
  ["peoplelist", "#/people", "desk", "dark", "en"],
  ["personrecord", "#/people/emp-001", "desk", "light", "ar"],
];

const browser = await chromium.launch({
  args: ["--disable-dev-shm-usage"] });
const overLimit = [];
for (const [name, hash, size, theme, lang, prepare] of SHOTS) {
  const id = `${tag}-${name}-${size}-${theme}-${lang}`;
  const ctx = await browser.newContext({
    ...(size === "desk" ? DESK : PHONE), reducedMotion: "reduce" });
  await ctx.addInitScript(([t, l]) => {
    localStorage.setItem("opening", "seen");
    localStorage.setItem("signedIn", "hr");
    localStorage.setItem("prefs",
      JSON.stringify({ lang: l === "en" ? null : l, theme: t }));
  }, [theme, lang]);
  const page = await ctx.newPage();
  await page.goto(`${base}/${hash}`);
  await page.waitForTimeout(1500);
  if (prepare) await prepare(page);
  await page.waitForTimeout(300);
  const file = join(out, `${id}.jpg`);
  let buf = await page.screenshot({ fullPage: false, type: "jpeg",
    quality: 80 });
  let quality = 80;
  if (buf.length > MAX_BYTES) {
    quality = 70;
    buf = await page.screenshot({ fullPage: false, type: "jpeg",
      quality: 70 });
    overLimit.push(`${id}.jpg (${Math.round(buf.length / 1024)} KB at q70)`);
  }
  writeFileSync(file, buf);
  console.log(file, Math.round(buf.length / 1024), "KB", `q${quality}`);
  await ctx.close();
}
await browser.close();
if (overLimit.length > 0) {
  console.log("Over 300 KB at q80, re-shot at q70:\n " + overLimit.join("\n "));
}
