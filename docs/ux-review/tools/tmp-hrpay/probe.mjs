import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const out = "../../docs/ux-review/shots/hrpay";
const b = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => { localStorage.setItem("opening", "seen"); if (!localStorage.getItem("signedIn")) localStorage.setItem("signedIn", "hr"); });
const p = await ctx.newPage();
await p.goto("http://localhost:4317/#/pay-run/settlements/emp-014"); await p.waitForSelector("main"); await p.waitForTimeout(1200);
console.log("rail?", await p.evaluate(() => !!document.querySelector("nav a[href='#/']") + " navs=" + document.querySelectorAll("nav").length));
const t0 = Date.now();
await p.getByRole("button", { name: /173,928\.08/ }).first().click();
// measure settle: poll running animations
for (const t of [200, 500, 900, 1300, 1800, 2500]) { await p.waitForTimeout(t - (Date.now() - t0) > 0 ? t - (Date.now() - t0) : 0); const a = await p.evaluate(() => document.getAnimations().filter((x) => x.playState === "running").length); console.log("t", t, "running anims", a); }
const d = await p.evaluate(() => { const dlg = document.querySelector("[role=dialog]"); const sc = [...dlg.querySelectorAll("*"), dlg].filter((x) => x.scrollHeight > x.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(x).overflowY)).map((x) => ({ cls: String(x.className), sh: x.scrollHeight, ch: x.clientHeight })); const fonts = {}; for (const el of dlg.querySelectorAll("*")) { if ([...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) { const f = getComputedStyle(el).fontSize + "/" + getComputedStyle(el).fontWeight; fonts[f] = (fonts[f] || 0) + 1; } } const close = dlg.querySelector("button"); const cr = close.getBoundingClientRect(); return { sc, fonts, close: [cr.width, cr.height], text: dlg.innerText.length }; });
console.log(JSON.stringify(d));
await p.mouse.move(1160, 600); await p.mouse.wheel(0, 500); await p.waitForTimeout(600);
await p.screenshot({ path: `${out}/demo-21-explain-drawer-mid--desktop.jpg`, type: "jpeg", quality: 58 });
await p.mouse.wheel(0, 3000); await p.waitForTimeout(800);
await p.screenshot({ path: `${out}/demo-21-explain-drawer-bottom--desktop.jpg`, type: "jpeg", quality: 58 });
await p.keyboard.press("Escape"); await p.waitForTimeout(500);
// tabs on settlement
for (const t of ["Dates", "Settlement document", "E-signature"]) { await p.getByRole("tab", { name: t }).click().catch((e) => console.log("tabfail", t)); await p.waitForTimeout(600); await p.screenshot({ path: `${out}/settle-tab-${t.toLowerCase().replace(/\W+/g, "-")}--desktop.jpg`, type: "jpeg", quality: 58 }); }
// toast timing on home
await p.evaluate(() => { location.hash = "#/"; }); await p.waitForTimeout(1000);
await p.getByRole("button", { name: "Enter bank details" }).first().click(); await p.waitForTimeout(500);
await p.getByRole("button", { name: "Fill from bank letter" }).click(); await p.waitForTimeout(300);
const t1 = Date.now(); await p.getByRole("button", { name: "Save and check" }).click();
let seen = null, gone = null;
for (let i = 0; i < 160; i++) { const has = await p.evaluate(() => { const u = [...document.querySelectorAll("button")].find((b) => b.innerText.trim() === "Undo"); if (!u) return null; const r = u.getBoundingClientRect(); const t = u.closest("[class*=toast],[class*=region]"); const c = getComputedStyle(u.parentElement); return { w: r.width, h: r.height, pbg: c.backgroundColor, pr: c.borderRadius, pfs: c.fontSize, pw: u.parentElement.getBoundingClientRect().width }; }); if (has && !seen) { seen = Date.now() - t1; console.log("toast seen at", seen, JSON.stringify(has)); } if (!has && seen && !gone) { gone = Date.now() - t1; console.log("toast gone at", gone); break; } await p.waitForTimeout(100); }
await b.close();
