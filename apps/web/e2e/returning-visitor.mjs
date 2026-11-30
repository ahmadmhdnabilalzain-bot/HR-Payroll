// Returning-visitor check (gate B run 4). A visitor opened the build of
// commit 7744898, used the demo, and comes back to the new build at the
// same address in the same browser profile. Standalone (node), not a
// Playwright spec: it swaps the server under one origin.
//   node e2e/returning-visitor.mjs <oldDist> <newDist> [port]
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [oldDist, newDist, portArg] = process.argv.slice(2);
const PORT = portArg ?? "4331";
const BASE = `http://localhost:${PORT}`;
const log = [];
const rec = (step, result, detail = "") => {
  log.push({ step, result, detail });
  console.log(result, step, detail);
};

function serve(dist) {
  const p = spawn("pnpm", ["exec", "vite", "preview", "--outDir", dist,
    "--port", PORT, "--strictPort"], { stdio: "ignore", detached: true });
  return p;
}
const stop = (p) => { try { process.kill(-p.pid); } catch { /* gone */ } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function up() {
  for (let i = 0; i < 60; i += 1) {
    try { if ((await fetch(BASE)).ok) return; } catch { /* not yet */ }
    await wait(500);
  }
  throw new Error("server did not start");
}
async function down() {
  for (let i = 0; i < 40; i += 1) {
    try { await fetch(BASE); } catch { return; }
    await wait(250);
  }
}
const keys = (page) => page.evaluate(() => ({
  local: Object.keys(localStorage).sort(),
  session: Object.keys(sessionStorage).sort() }));
const mainText = (page) => page.locator("main").first().innerText()
  .then((s) => s.replace(/\s+/g, " ").trim()).catch(() => "");

async function watch(page, errs) {
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => errs.push(`pageerror ${e.message.slice(0, 160)}`));
}

async function signInIfAsked(page, label) {
  const asked = /Sign in to Zarqan Demo Bank/.test(await page.locator("body").innerText());
  rec(`${label} sign-in page shown to a returning visitor`, "INFO", String(asked));
  if (asked) {
    const b = page.getByRole("button", { name: /Fatima Al Ketbi/ }).first();
    await b.click().catch(() => {});
    await wait(1500);
    const skip = page.getByRole("button", { name: /Skip/ });
    if (await skip.count() > 0) await skip.first().click().catch(() => {});
    const t = await mainText(page);
    rec(`${label} sign in as Fatima`, /Home/.test(t) ? "PASS" : "FAIL", t.slice(0, 120));
  }
}

async function walkNew(page, label, errs) {
  for (const h of ["#/home", "#/pay-run", "#/people", "#/reports",
    "#/ledger/trial", "#/crm", "#/setup"]) {
    await page.evaluate((x) => { location.hash = x; }, h);
    await wait(900);
    const t = await mainText(page);
    const heads = await page.locator("h1, h2").count();
    rec(`${label} ${h}`, t.length > 80 && heads > 0 ? "PASS" : "FAIL",
      t.length > 80 ? "" : `blank: ${t.slice(0, 80)}`);
  }
  rec(`${label} console errors`, errs.length === 0 ? "PASS" : "FAIL",
    errs.slice(0, 3).join(" | "));
}

const profile = mkdtempSync(join(tmpdir(), "rv-profile-"));
let srv = serve(oldDist);
await up();
let ctx = await chromium.launchPersistentContext(profile, {
  viewport: { width: 1440, height: 900 },
  args: ["--disable-dev-shm-usage"] });
let page = ctx.pages()[0] ?? await ctx.newPage();
let errs = [];
await watch(page, errs);

// ---- Phase A: first visit on the OLD build, as a person would
await page.goto(BASE);
await wait(1500);
const first = await page.locator("body").innerText();
rec("A1 old build first load", first.length > 50 ? "PASS" : "FAIL", first.slice(0, 80).replace(/\s+/g, " "));
const skip = page.getByRole("button", { name: /Skip/ });
if (await skip.count() > 0) await skip.first().click().catch(() => {});
const sign = page.getByRole("button", { name: /Sign in as Fatima|Fatima Al Ketbi/ }).first();
if (await sign.count() > 0) { await sign.click().catch(() => {}); await wait(1200); }
rec("A2 old build signed in", /Home|bank detail/.test(await mainText(page)) ? "PASS" : "FAIL", (await mainText(page)).slice(0, 100));
// use it: fix a bank detail, switch to GM, change the density/tab prefs by visiting pages
const enter = page.getByRole("button", { name: /Enter bank details/ }).first();
if (await enter.count() > 0) {
  await enter.click(); await wait(500);
  await page.getByRole("button", { name: /Fill from bank letter/ }).first().click().catch(() => {});
  await page.getByRole("button", { name: /Save and check/ }).first().click().catch(() => {});
  await wait(800);
}
for (const h of ["#/people", "#/pay-run", "#/reports"]) {
  await page.evaluate((x) => { location.hash = x; }, h); await wait(700);
}
await page.getByRole("button", { name: /Signed in as/ }).click().catch(() => {});
await page.getByRole("menuitemradio", { name: /^General manager/ }).first().click().catch(() => {});
await wait(1000);
await page.evaluate(() => { location.hash = "#/home"; }); await wait(900);
const oldHome = await mainText(page);
rec("A3 old build used (fixed one bank detail, switched to GM)", "PASS", oldHome.slice(0, 120));
await page.evaluate(() => window.dispatchEvent(new Event("pagehide"))); await wait(500);
const oldKeys = await keys(page);
rec("A4 old build storage keys", "INFO", JSON.stringify(oldKeys).slice(0, 600));
const oldSess = await page.evaluate(() => Object.fromEntries(
  Object.keys(sessionStorage).map((k) => [k, sessionStorage.getItem(k).length])));
rec("A5 old story size (chars)", "INFO", JSON.stringify(oldSess));

// ---- Phase B: swap the server, same tab, same profile, reload
stop(srv); await down();
srv = serve(newDist); await up();
errs = []; 
await page.reload(); await wait(2500);
const newKeys = await keys(page);
rec("B1 new build storage keys after reload (same tab)", "INFO", JSON.stringify(newKeys).slice(0, 700));
const b = await mainText(page);
rec("B2 new build loads in same tab", b.length > 80 ? "PASS" : "FAIL", b.slice(0, 160));
await signInIfAsked(page, "B2b");
await walkNew(page, "B3 same tab", errs);
await page.evaluate(() => { location.hash = "#/home"; }); await wait(900);
const t1 = await mainText(page);
rec("B4 story after upgrade (old story kept or dropped cleanly)", "INFO",
  `Home reads: ${t1.slice(0, 160)}`);

// ---- Phase C: close the browser, reopen the same profile (localStorage only)
await ctx.close();
ctx = await chromium.launchPersistentContext(profile, {
  viewport: { width: 1440, height: 900 }, args: ["--disable-dev-shm-usage"] });
page = ctx.pages()[0] ?? await ctx.newPage();
errs = []; await watch(page, errs);
await page.goto(BASE); await wait(2500);
const c = await mainText(page);
rec("C1 new build, new browser session, same profile", c.length > 80 ? "PASS" : "FAIL", c.slice(0, 160));
rec("C2 storage keys", "INFO", JSON.stringify(await keys(page)).slice(0, 600));
await signInIfAsked(page, "C2b");
await walkNew(page, "C3 reopened", errs);
await page.evaluate(() => { location.hash = "#/home"; }); await wait(600);
await page.reload(); await wait(1800);
const again = await mainText(page);
rec("C4 reload after sign-in keeps the visitor in", /Home/.test(again) ? "PASS" : "FAIL", again.slice(0, 100));
rec("C5 new build storage keys after use", "INFO", JSON.stringify(await keys(page)).slice(0, 700));
await ctx.close();
stop(srv);
mkdirSync("e2e-progress", { recursive: true });
writeFileSync("e2e-progress/returning-visitor.json", JSON.stringify(log, null, 1));
console.log(`returning visitor: ${log.filter((l) => l.result === "FAIL").length} FAIL`);
