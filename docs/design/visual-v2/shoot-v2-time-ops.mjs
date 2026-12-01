#!/usr/bin/env node
/**
 * Visual v2 proof shots for the Operations area (time-section pages).
 *   node docs/design/visual-v2/shoot-v2-time-ops.mjs <before|after> \
 *     --base=URL [--only=slug] [--main]
 * Per page: desktop 1440x900 light EN and phone 390x844 light EN (DPR 1,
 * JPEG q75 so each stays under 300 KB). --main adds dark EN and light AR
 * for the area's main page. Needs a running preview server of the build.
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
const only = (argv.find((a) => a.startsWith("--only=")) ?? "--only=")
  .split("=")[1];
const main = argv.includes("--main");
const out = join(here, "shots", "v2-time-ops");
mkdirSync(out, { recursive: true });

/* slug, signed-in role, hash. Slugs are the page's proof name. */
const PAGES = [
  ["attendance-today", "hr", "#/time-off/today"],
  ["team-today", "manager", "#/time-off/team-today"],
  ["tasks", "hr", "#/time-off/tasks"],
  ["my-tasks", "employee", "#/me/tasks"],
  ["schedules", "hr", "#/time-off/schedules"],
  ["my-schedule", "employee", "#/me/schedule"],
  ["shifts", "hr", "#/time-off/shifts"],
  ["my-shifts", "employee", "#/me/shifts"],
  ["balances", "hr", "#/time-off/balances"],
  ["attendance", "hr", "#/time-off/attendance"],
  ["register", "hr", "#/time-off/register"],
  ["punches", "hr", "#/time-off/punches"],
  ["roster", "hr", "#/time-off/roster"],
  ["plan", "hr", "#/time-off/plan"],
  ["against", "hr", "#/time-off/against"],
  ["overtime", "hr", "#/time-off/overtime"],
  ["crew-overtime", "hr", "#/time-off/overtime/crew"],
  ["comp-off", "hr", "#/time-off/more/comp-off"],
  ["grants", "hr", "#/time-off/more/grants"],
  ["leave-requests", "hr", "#/time-off"],
  ["leave-for", "hr", "#/time-off/more/leave-for"],
  ["encash", "hr", "#/time-off/more/encash"],
  ["liability", "hr", "#/time-off/more/liability"],
  ["corrections", "hr", "#/time-off/more/corrections"],
  ["phone", "hr", "#/time-off/more/phone"],
  ["wfh", "hr", "#/time-off/more/wfh"],
  ["kiosk", "hr", "#/time-off/more/kiosk"],
  ["cover", "hr", "#/time-off/more/cover"],
  ["clock-log", "hr", "#/time-off/clock-log"],
  ["my-time-card", "employee", "#/me/timecard"],
  ["fleet-vehicles", "hr", "#/fleet/vehicles"],
  ["fleet-fines", "hr", "#/fleet/fines"],
  ["fleet-reminders", "hr", "#/fleet/reminders"],
  ["it-requests", "it", "#/it/requests"],
  ["it-stock", "it", "#/it/stock"],
  ["it-assets", "it", "#/it/assets"],
  ["okr-company", "hr", "#/okr/company"],
  ["okr-me", "employee", "#/okr/me"],
  ["okr-checkins", "hr", "#/okr/checkins"],
  ["okr-departments", "employee", "#/okr/departments"],
  ["okr-tree", "hr", "#/okr/tree"],
  ["okr-dashboard", "gm", "#/okr/dashboard"],
  ["okr-review", "hr", "#/okr/review/q4-2026"],
];
const MAIN = new Set(["attendance-today"]);

const DESK = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1, isMobile: true, hasTouch: true };

const browser = await chromium.launch({
  args: ["--disable-dev-shm-usage", "--no-sandbox"] });
const variants = [["desk", DESK, "light", "en"],
  ["phone", PHONE, "light", "en"]];
for (const [slug, role, hash] of PAGES) {
  if (only && slug !== only) continue;
  const list = [...variants];
  if (main && MAIN.has(slug)) {
    list.push(["desk", DESK, "dark", "en"], ["desk", DESK, "light", "ar"]);
  }
  for (const [size, opts, theme, lang] of list) {
    const ctx = await browser.newContext({ ...opts, reducedMotion: "reduce" });
    await ctx.addInitScript(([t, l, r]) => {
      localStorage.setItem("opening", "seen");
      localStorage.setItem("signedIn", r);
      localStorage.setItem("prefs",
        JSON.stringify({ lang: l === "en" ? null : l, theme: t }));
    }, [theme, lang, role]);
    const page = await ctx.newPage();
    await page.goto(`${base}/${hash}`);
    await page.waitForTimeout(1200);
    const suffix = theme === "light" && lang === "en" ? "" : `-${theme}-${lang}`;
    const file = join(out, `${tag}-${slug}-${size}${suffix}.jpg`);
    await page.screenshot({ path: file, fullPage: false, type: "jpeg",
      quality: 75 });
    const kb = Math.round(statSync(file).size / 1024);
    console.log(file, kb, "KB", kb > 300 ? "OVER 300KB" : "");
    await ctx.close();
  }
}
await browser.close();
