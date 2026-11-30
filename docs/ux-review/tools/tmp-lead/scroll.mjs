import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const b = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
for (const [w, h] of [[1440, 900], [1920, 1080]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(() => { localStorage.setItem("opening", "seen");
    localStorage.setItem("signedIn", "hr"); });
  const p = await ctx.newPage();
  await p.goto("http://localhost:4317/#/reports/dashboard-exec");
  await p.waitForTimeout(1500);
  const before = await p.evaluate(() => { const a = document.querySelector('nav a[href="#/"], nav a'); const r = a.getBoundingClientRect(); return { top: r.top, zoom: getComputedStyle(document.documentElement).zoom, iw: innerWidth }; });
  await p.mouse.wheel(0, 600); await p.waitForTimeout(600);
  const after = await p.evaluate(() => { const a = document.querySelector('nav a[href="#/"], nav a'); const r = a.getBoundingClientRect(); const hd = document.querySelector("header").getBoundingClientRect(); return { top: r.top, text: a.innerText, headerBottom: hd.bottom }; });
  console.log(w, JSON.stringify(before), JSON.stringify(after));
  await p.screenshot({ path: `../../docs/ux-review/shots/lead/scrolled-exec--hr-${w}.jpg`, type: "jpeg", quality: 58 });
  await ctx.close();
}
await b.close();
