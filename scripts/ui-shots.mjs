#!/usr/bin/env node
/**
 * Screenshots of routed screens for the look-at-it pass (LEDGER 24cr).
 *
 *   node scripts/ui-shots.mjs --out docs/verification/ui-screens/pay \
 *     --routes "#/pay-run/gate,#/payables/bills" [--themes light,dark] \
 *     [--widths 1440] [--lang en] [--seat hr] [--port 4431]
 *
 * Themes are the saved values (light = Paper, dark = Ink, sunlit,
 * oled). Width 1440 uses height 900, device pixel ratio 1. Starts its
 * own vite dev server on --port unless UI_BASE_URL is set.
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const WEB = resolve(HERE, "..", "apps", "web");
const { chromium } = createRequire(join(WEB, "package.json"))(
  "@playwright/test");
const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf(n);
  return i < 0 ? d : args[i + 1];
};
const OUT = resolve(opt("--out", "ui-shots"));
const ROUTES = opt("--routes", "").split(",").filter(Boolean);
const THEMES = opt("--themes", "light,dark").split(",");
const WIDTHS = opt("--widths", "1440").split(",").map(Number);
const LANG = opt("--lang", "en");
const SEAT = opt("--seat", "hr");
const PORT = Number(opt("--port", "4431"));
const BASE = process.env.UI_BASE_URL ?? `http://localhost:${PORT}`;
const SEAT_NAME = {
  hr: /^HR manager/, gm: /^General manager/, manager: /^Team manager/,
  employee: /^Employee/, it: /^IT manager/,
  finance_officer: /^Finance officer/, accountant: /^Accountant/,
  pro_coordinator: /^PRO coordinator/, recruiter: /^Recruiter/,
};
const slug = (h) => h.replace(/^#\/?/, "").replace(/[^\w]+/g, "-") || "home";

async function up(url) {
  for (let i = 0; i < 180; i++) {
    try { if ((await fetch(url)).ok) return; } catch { /* wait */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`no server at ${url}`);
}

const server = process.env.UI_BASE_URL !== undefined ? null
  : spawn("pnpm", ["exec", "vite", "--port", String(PORT), "--strictPort",
    "--host", "127.0.0.1"], { cwd: WEB, stdio: "ignore" });
try {
  await up(BASE);
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    args: ["--disable-dev-shm-usage"] });
  for (const theme of THEMES) {
    for (const w of WIDTHS) {
      const ctx = await browser.newContext({
        viewport: { width: w, height: w >= 1440 ? 900 : 800 },
        deviceScaleFactor: 1,
        storageState: { cookies: [], origins: [{ origin: BASE,
          localStorage: [{ name: "opening", value: "seen" },
            { name: "signedIn", value: "hr" },
            { name: "prefs", value: JSON.stringify({ lang: LANG, theme }) },
          ] }] },
      });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text().slice(0, 120));
      });
      await page.goto(BASE);
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      if (SEAT !== "hr") {
        await page.getByRole("button", { name: /Signed in as/ }).first()
          .click();
        await page.getByRole("menuitemradio", { name: SEAT_NAME[SEAT] })
          .first().click();
        await page.waitForTimeout(300);
      }
      for (const r of ROUTES) {
        await page.evaluate((h) => { location.hash = h; }, r);
        await page.waitForTimeout(900);
        const f = join(OUT, `${slug(r)}.${theme}.${w}.${LANG}.png`);
        await page.screenshot({ path: f, fullPage: false });
        console.log(f);
      }
      if (errors.length > 0) console.log(`console errors: ${errors[0]}`);
      await ctx.close();
    }
  }
  await browser.close();
} finally {
  server?.kill();
}
