#!/usr/bin/env node
/**
 * Visual v2 proof shots: HR home, a person's profile and the phone home.
 *   node docs/design/visual-v2/shoot.mjs <before|after> --base=URL
 * JPEG, quality 80. Desktop 1440x900 at DPR 2 (the first screen) plus a
 * full-page copy at DPR 1; phone 390x844 at DPR 2. Needs a running
 * preview server of the build to shoot.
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
const out = join(here, "shots");
mkdirSync(out, { recursive: true });

const DESK = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2, isMobile: true, hasTouch: true };
/* name, role, hash, size, theme, language */
const SHOTS = [
  ["home-hr", "hr", "#/home", "desk", "light", "en"],
  ["home-hr", "hr", "#/home", "desk", "dark", "en"],
  ["home-hr", "hr", "#/home", "desk", "light", "ar"],
  ["profile", "hr", "#/people/emp-001", "desk", "light", "en"],
  ["profile", "hr", "#/people/emp-001", "desk", "dark", "en"],
  ["profile", "hr", "#/people/emp-001", "desk", "light", "ar"],
  ["profile-phone", "hr", "#/people/emp-001", "phone", "light", "en"],
  ["phone-home", "employee", "#/home", "phone", "light", "en"],
  ["phone-home", "employee", "#/home", "phone", "dark", "en"],
  ["phone-home", "employee", "#/home", "phone", "light", "ar"],
  ["phone-home-hr", "hr", "#/home", "phone", "light", "en"],
];

const browser = await chromium.launch({
  args: ["--disable-dev-shm-usage"] });
for (const [name, role, hash, size, theme, lang] of SHOTS) {
  const id = `${tag}-${name}-${theme}-${lang}`;
  if (only && !id.includes(only)) continue;
  const passes = size === "desk"
    ? [[{ ...DESK, deviceScaleFactor: 2 }, false, ""],
      [{ ...DESK, deviceScaleFactor: 1 }, true, "-full"]]
    : [[PHONE, false, ""], [{ ...PHONE, deviceScaleFactor: 1 }, true,
      "-full"]];
  for (const [opts, fullPage, suffix] of passes) {
    const ctx = await browser.newContext({ ...opts,
      reducedMotion: "reduce" });
    await ctx.addInitScript(([t, l, r]) => {
      localStorage.setItem("opening", "seen");
      localStorage.setItem("signedIn", r);
      localStorage.setItem("prefs",
        JSON.stringify({ lang: l === "en" ? null : l, theme: t }));
    }, [theme, lang, role]);
    const page = await ctx.newPage();
    await page.goto(`${base}/${hash}`);
    await page.waitForTimeout(1500);
    const file = join(out, `${id}${suffix}.jpg`);
    await page.screenshot({ path: file, fullPage, type: "jpeg",
      quality: 80 });
    console.log(file, Math.round(statSync(file).size / 1024), "KB");
    await ctx.close();
  }
}
await browser.close();
