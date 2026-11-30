import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const VP = { desktop: [1440, 900], laptop: [1280, 720], phone: [390, 844] };
const vp = process.argv[2] || "desktop";
const only = (process.argv[3] || "").split(",").filter(Boolean);
const out = "../../docs/ux-review/shots/finance";
const state = JSON.parse(readFileSync("../../docs/ux-review/tools/state-signed.json", "utf8"));
const [w, h] = VP[vp];
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: vp === "phone", hasTouch: vp === "phone" });
await ctx.addInitScript(([st]) => { try {
  localStorage.setItem("opening", "seen");
  if (!sessionStorage.getItem("__ux_seeded")) {
    localStorage.setItem("signedIn", "gm");
    for (const [k, v] of Object.entries(st)) sessionStorage.setItem(k, v);
    sessionStorage.setItem("__ux_seeded", "1");
  } } catch {} }, [state]);
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("PAGEERR", String(e).slice(0, 200)));
const shot = async (n, full) => { if (only.length && !only.includes(n)) return;
  await page.screenshot({ path: `${out}/s2-${n}--${vp}.jpg`, type: "jpeg", quality: 58, fullPage: !!full }); console.log("shot", n); };
const go = async (hsh) => { await page.evaluate((x) => { location.hash = x; }, hsh); await page.waitForTimeout(900); };
const step = async (name, fn) => { try { await fn(); } catch (e) { console.log("FAIL", name, String(e).slice(0, 300)); } };
await page.goto("http://localhost:4317/"); await page.waitForSelector("main, h1");
await step("journals", async () => { await go("#/ledger/journals"); await shot("01-journals", false); });
await step("trial", async () => { await go("#/ledger/trial"); await shot("02-trial"); });
await step("explain", async () => {
  const info = await page.evaluate(() => {
    const c = [...document.querySelectorAll("main button, main a, main [role=button]")].filter((e) => /933,730/.test(e.innerText));
    return c.map((e) => e.tagName + "." + e.className + "|" + getComputedStyle(e).textDecorationLine + "|" + getComputedStyle(e).borderBottomStyle);
  });
  console.log("explain candidates", info);
  await go("#/books/statements"); await page.locator("main button").filter({ hasText: /938,680/ }).first().click(); await page.waitForTimeout(1800);
  await page.waitForTimeout(900); await shot("03-explain");
  const d = await page.evaluate(() => { const el = document.querySelector("[role=dialog], aside[aria-label], dialog[open]");
    if (!el) return null; const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return { tag: el.tagName, cls: el.className, w: Math.round(r.width), h: Math.round(r.height), left: Math.round(r.left), radius: s.borderTopLeftRadius, pad: s.paddingTop + " " + s.paddingLeft, shadow: s.boxShadow.slice(0, 60), text: el.innerText.slice(0, 400) }; });
  console.log("drawer", JSON.stringify(d));
  await page.keyboard.press("Escape"); await page.waitForTimeout(400);
});
await step("bills", async () => { await go("#/payables/bills"); await shot("04-bills", false); });
await step("bill", async () => {
  await page.locator("main").getByText("GP-2026-0388").first().click(); await page.waitForTimeout(900);
  console.log("after bill click hash", await page.evaluate(() => location.hash));
  await shot("05-bill", false);
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
});
await step("payments", async () => { if (!/payables\/bills$/.test(await page.evaluate(() => location.hash))) await go("#/payables/bills");
  await page.locator("main").getByRole("link", { name: "Payments", exact: true }).or(page.locator("main").getByRole("tab", { name: "Payments", exact: true })).or(page.locator("main").getByRole("button", { name: "Payments", exact: true })).first().click();
  await page.waitForTimeout(900); console.log("hash", await page.evaluate(() => location.hash)); await shot("06-payments"); });
await step("overview", async () => {
  await page.locator("main").getByRole("link", { name: "Overview", exact: true }).or(page.locator("main").getByRole("tab", { name: "Overview", exact: true })).or(page.locator("main").getByRole("button", { name: "Overview", exact: true })).first().click();
  await page.waitForTimeout(900); console.log("hash", await page.evaluate(() => location.hash)); await shot("07-overview", false); });
await step("switch", async () => {
  await page.getByRole("button", { name: /^Signed in as/ }).click(); await page.waitForTimeout(400);
  await shot("08-rolemenu");
  await page.getByRole("menuitemradio", { name: /Fatima|HR manager/ }).first().click(); await page.waitForTimeout(900); });
await step("recon", async () => { await go("#/pay-run/recon"); await shot("09-recon", false);
  await page.getByRole("button", { name: /Load and match/ }).first().click(); await page.waitForTimeout(1500);
  await shot("10-recon-matched", false);
  await page.getByRole("button", { name: /Accept all 5 proposals/ }).first().click(); await page.waitForTimeout(1500);
  await shot("11-recon-accepted", false);
  const m = await page.evaluate(() => { const main = document.querySelector("main"); return { text: main.innerText.slice(0, 900), over: document.documentElement.scrollWidth - innerWidth }; });
  console.log(JSON.stringify(m));
});
await browser.close();
