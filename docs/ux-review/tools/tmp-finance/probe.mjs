import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const state = JSON.parse(readFileSync("../../docs/ux-review/tools/state-signed.json", "utf8"));
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await ctx.addInitScript(([st]) => { try { localStorage.setItem("opening", "seen");
  if (!sessionStorage.getItem("__ux_seeded")) { localStorage.setItem("signedIn", "gm");
    for (const [k, v] of Object.entries(st)) sessionStorage.setItem(k, v); sessionStorage.setItem("__ux_seeded", "1"); } } catch {} }, [state]);
const page = await ctx.newPage();
await page.goto("http://localhost:4317/"); await page.waitForSelector("main, h1");

for (const h of ["#/ledger/trial", "#/books/statements"]) {
await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(900);
console.log(h, await page.evaluate(() => { const o = []; for (const e of document.querySelectorAll("main button, main [role=button]")) { o.push(e.className.slice(0,30) + " :: " + (e.innerText||e.getAttribute("aria-label")||"").slice(0, 40).replace(/\n/g," ") + " | bb=" + getComputedStyle(e).borderBottom.slice(0,40)); } return o; }));
}
// account page from trial row
await page.evaluate(() => { location.hash = "#/ledger/trial"; }); await page.waitForTimeout(700);
await page.locator("main tbody tr").nth(1).locator("td").nth(2).click(); await page.waitForTimeout(900);
console.log("after row click", await page.evaluate(() => location.hash));
await page.screenshot({ path: "../../docs/ux-review/shots/finance/s2-03a-trial-rowclick-account--desktop.jpg", type: "jpeg", quality: 58 });
await page.evaluate(() => { location.hash = "#/books/statements"; }); await page.waitForTimeout(900);
const b = page.locator("main button").filter({ hasText: /938,680/ }).first();
await b.click(); await page.waitForTimeout(900);
await page.screenshot({ path: "../../docs/ux-review/shots/finance/s2-03-explain-books--desktop.jpg", type: "jpeg", quality: 58 });
console.log(await page.evaluate(() => { const el = document.querySelector("[role=dialog], dialog[open]"); if (!el) return "no dialog"; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return JSON.stringify({ tag: el.tagName, cls: el.className, w: Math.round(r.width), h: Math.round(r.height), left: Math.round(r.left), top: Math.round(r.top), radius: s.borderTopLeftRadius, pad: s.paddingTop + " " + s.paddingLeft, text: el.innerText.slice(0, 500) }); }));
await browser.close();
