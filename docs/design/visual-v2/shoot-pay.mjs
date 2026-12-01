#!/usr/bin/env node
/**
 * Visual v2 proof shots for the Pay area (roll-out v2-pay).
 *   node docs/design/visual-v2/shoot-pay.mjs <before|after> --base=URL
 *     [--only=<page id>] [--full]
 * Writes docs/design/visual-v2/shots/v2-pay/<tag>-<page>-<size>-<theme>-
 * <lang>.jpg. Desktop 1440x900 at DPR 1 (the first screen), phone 390x844
 * at DPR 2. Needs a running preview server of the build to shoot.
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
const out = join(here, "shots", "v2-pay");
mkdirSync(out, { recursive: true });

/* Every Pay route a reader reaches: id, role, hash. */
const PAGES = [
  ["run-review", "hr", "#/pay-run/review"],
  ["run-fix", "hr", "#/pay-run/fix"],
  ["run-approve", "hr", "#/pay-run/approve"],
  ["run-pay", "hr", "#/pay-run/pay"],
  ["run-check", "hr", "#/pay-run/check"],
  ["runs", "hr", "#/pay-run/runs"],
  ["loans", "hr", "#/pay-run/loans"],
  ["revisions", "hr", "#/pay-run/revisions"],
  ["corrections", "hr", "#/pay-run/corrections"],
  ["run-corrections", "hr", "#/pay-run/run-corrections"],
  ["settlements", "hr", "#/pay-run/settlements"],
  ["fines", "hr", "#/pay-run/fines"],
  ["expenses", "hr", "#/pay-run/expenses"],
  ["deductions", "hr", "#/pay-run/deductions"],
  ["off-cycle", "hr", "#/pay-run/off-cycle"],
  ["gm", "gm", "#/pay-run/gm"],
  ["bonus", "hr", "#/pay-run/bonus"],
  ["commission", "hr", "#/pay-run/commission"],
  ["groups", "hr", "#/pay-run/groups"],
  ["elements", "hr", "#/pay-run/elements"],
  ["gate", "hr", "#/pay-run/gate"],
  ["recon", "hr", "#/pay-run/recon"],
  ["sandbox", "hr", "#/pay-run/more/sandbox"],
  ["more", "hr", "#/pay-run/more"],
  ["wps", "hr", "#/intel-pay/wps"],
  ["liability", "hr", "#/intel-pay/liability"],
  ["recurring", "hr", "#/intel-pay/recurring"],
  ["holdback", "hr", "#/intel-pay/holdback"],
];

/* [page, size, theme, lang] for the shots the proof needs. */
const SHOTS = [];
for (const [page] of PAGES) {
  SHOTS.push([page, "desk", "light", "en"]);
  SHOTS.push([page, "phone", "light", "en"]);
}
SHOTS.push(["run-review", "desk", "dark", "en"]);
SHOTS.push(["run-review", "desk", "light", "ar"]);

const browser = await chromium.launch({
  args: ["--disable-dev-shm-usage"] });
for (const [page, size, theme, lang] of SHOTS) {
  if (only && page !== only) continue;
  const [, role, hash] = PAGES.find((p) => p[0] === page);
  const id = `${tag}-${page}-${size}-${theme}-${lang}`;
  const opts = size === "desk"
    ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
    : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
      isMobile: true, hasTouch: true };
  const ctx = await browser.newContext({ ...opts, reducedMotion: "reduce" });
  await ctx.addInitScript(([t, l, r]) => {
    localStorage.setItem("opening", "seen");
    localStorage.setItem("signedIn", r);
    localStorage.setItem("prefs",
      JSON.stringify({ lang: l === "en" ? null : l, theme: t }));
  }, [theme, lang, role]);
  const pg = await ctx.newPage();
  await pg.goto(`${base}/${hash}`);
  await pg.waitForTimeout(1500);
  const file = join(out, `${id}.jpg`);
  await pg.screenshot({ path: file, type: "jpeg", quality: 70 });
  const kb = Math.round(statSync(file).size / 1024);
  console.log(file, kb, "KB", kb > 300 ? "OVER 300 KB" : "");
  await ctx.close();
}
await browser.close();
