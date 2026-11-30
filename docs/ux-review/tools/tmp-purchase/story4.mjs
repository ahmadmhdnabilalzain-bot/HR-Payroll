import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const vp = process.argv[2] || "desktop";
const VP = { desktop: [1440, 900], laptop: [1280, 720], phone: [390, 844] };
const [w, h] = VP[vp];
const out = "../../docs/ux-review/shots/purchase";
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: vp === "phone", hasTouch: vp === "phone" });
await ctx.addInitScript(() => { try { localStorage.setItem("opening", "seen");
  if (!sessionStorage.getItem("__ux_seeded")) { localStorage.setItem("signedIn", "gm"); sessionStorage.setItem("__ux_seeded", "1"); } } catch {} });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.log("PAGEERR", String(e).slice(0, 200)));
await page.goto("http://localhost:4317/");
await page.waitForSelector("main");
const shot = async (name, full) => { await page.waitForTimeout(800); await page.screenshot({ path: `${out}/s4-${name}--${vp}.jpg`, type: "jpeg", quality: 58, fullPage: !!full }); console.log(name, await page.evaluate(() => location.hash + " | " + (document.querySelector("h1")?.innerText || ""))); };
const go = async (hsh) => { await page.evaluate((x) => { location.hash = x; }, hsh); await page.waitForTimeout(500); };
const links = async () => page.evaluate(() => [...document.querySelectorAll("main a[href]")].map((a) => a.getAttribute("href") + " :: " + a.innerText.trim().slice(0, 40)));
const pill = async (name) => { const l = page.locator("main").getByRole("link", { name, exact: true }).first(); if (await l.count()) { await l.click(); return true; } const b = page.locator("main").getByRole("tab", { name, exact: true }).first(); if (await b.count()) { await b.click(); return true; } console.log("NO PILL", name); return false; };
await go("#/purchase/requisitions"); await shot("01-reqs");

await pill("Orders"); await shot("02-orders", true);

await page.locator("main").getByRole("link", { name: /PO-0002/ }).first().click(); await shot("03-po2", true);
await pill("Receipts"); await shot("04-receipts", true);

const grn = page.locator("main").getByRole("link", { name: /GRN-0002/ }).first();
if (await grn.count()) { await grn.click(); await shot("05-grn2", true); await page.goBack(); }
await pill("Bills to match"); await shot("06-bills", true);

const pi = page.locator("main").getByRole("link", { name: /PI-0003/ }).first();
if (await pi.count()) { await pi.click(); await shot("07-bill-nomatch", true);  }
await pill("Commitments"); await shot("08-commitments", true);
// switch role
await page.getByRole("button", { name: /^Signed in as/ }).click(); await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/s4-09-rolemenu--${vp}.jpg`, type: "jpeg", quality: 58 });
await page.getByRole("menuitemradio", { name: /Team manager|Arjun Menon/i }).first().click(); await page.waitForTimeout(700);
await go("#/purchase/requisitions/req-s2"); await shot("10-req2-manager", true);
const so = page.locator("main").getByRole("button", { name: /^Sign off/ }).first();
console.log("signoff btn", await so.count(), await so.evaluate((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return [s.height, s.fontSize, s.backgroundColor, s.borderRadius, Math.round(r.top), Math.round(r.left)].join(" "); }).catch(() => ""));
await so.click().catch((e) => console.log("click fail", String(e).slice(0, 100)));
await page.waitForTimeout(300); await page.screenshot({ path: `${out}/s4-11-req2-mid--${vp}.jpg`, type: "jpeg", quality: 58 });
await shot("12-req2-signed", true);
console.log(await page.evaluate(() => document.querySelector("main").innerText.slice(0, 900)));
for (const [n, r] of [["13-stock-items", "#/stock/items"], ["14-stock-valuation", "#/stock/valuation"], ["15-stock-movements", "#/stock/movements"], ["16-stock-low", "#/stock/low"], ["17-stock-counts", "#/stock/counts"]]) { await go(r); await shot(n, n.includes("valuation") || n.includes("items")); }
await browser.close();
