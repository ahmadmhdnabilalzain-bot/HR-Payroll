#!/usr/bin/env node
/* Visual v2 proof shots for the books and hiring area.
 *   node docs/design/visual-v2/shoot-books.mjs <before|after> --base=URL
 * Desktop 1440x900 DPR 2 (light EN) and phone 390x844 DPR 2 (light EN)
 * for every page below; the Journals page also gets dark EN and light AR.
 * Output: docs/design/visual-v2/shots/v2-books-hiring/.
 */
import { createRequire } from "node:module";
import { mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, "../../../apps/web/package.json"));
const { chromium } = require("@playwright/test");

const argv = process.argv.slice(2);
const tag = argv.find((a) => !a.startsWith("--")) ?? "after";
const base = (argv.find((a) => a.startsWith("--base=")) ??
  "--base=http://localhost:4611").split("=")[1];
const out = join(here, "shots", "v2-books-hiring");
mkdirSync(out, { recursive: true });

/* name, role, hash */
const PAGES = [
  ["journals", "hr", "#/ledger/journals"],
  ["periods", "hr", "#/ledger/periods"],
  ["recurring", "hr", "#/books/recurring"],
  ["close", "hr", "#/books/close"],
  ["vat", "hr", "#/taxreturns/vat"],
  ["ct", "hr", "#/taxreturns/ct"],
  ["feed", "hr", "#/ledger/feed"],
  ["recruiting", "hr", "#/people/recruiting"],
  ["board", "hr", "#/people/recruiting/board"],
  ["inbox", "hr", "#/home/tasks"],
];
/* name, role, hash, size, theme, language */
const EXTRA = [
  ["journals", "hr", "#/ledger/journals", "desk", "dark", "en"],
  ["journals", "hr", "#/ledger/journals", "desk", "light", "ar"],
];
const SHOTS = [
  ...PAGES.flatMap(([n, r, h]) => [
    [n, r, h, "desk", "light", "en"], [n, r, h, "phone", "light", "en"]]),
  ...EXTRA,
];
const DESK = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
  isMobile: true, hasTouch: true };

const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
for (const [name, role, hash, size, theme, lang] of SHOTS) {
  const id = `${tag}-${name}-${size}-${theme}-${lang}`;
  const ctx = await browser.newContext({
    ...(size === "desk" ? DESK : PHONE), reducedMotion: "reduce" });
  await ctx.addInitScript(([t, l, r]) => {
    localStorage.setItem("opening", "seen");
    localStorage.setItem("signedIn", r);
    localStorage.setItem("prefs",
      JSON.stringify({ lang: l === "en" ? null : l, theme: t }));
  }, [theme, lang, role]);
  const page = await ctx.newPage();
  await page.goto(`${base}/${hash}`);
  await page.waitForTimeout(1500);
  const file = join(out, `${id}.jpg`);
  await page.screenshot({ path: file, type: "jpeg", quality: 72 });
  console.log(file, Math.round(statSync(file).size / 1024), "KB");
  await ctx.close();
}
await browser.close();
