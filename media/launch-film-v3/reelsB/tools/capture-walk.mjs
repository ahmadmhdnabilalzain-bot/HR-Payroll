// The sign-off walk, then a list of routes in the same page (state lives in the page).  node walk.mjs <list.json> <outdir> <dsf>
import { createRequire } from "node:module"; import fs from "node:fs";
const S = process.env.S; const req = createRequire(S + "/w8/apps/web/package.json"); const { chromium } = req("@playwright/test");
const list = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), OUT = process.argv[3], dsf = Number(process.argv[4] ?? 1); fs.mkdirSync(OUT, { recursive: true });
const BASE = "http://localhost:4190";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--disable-dev-shm-usage", "--hide-scrollbars"] });
const ctx = await b.newContext({ viewport: { width: 1440, height: Number(process.env.VH ?? 900) }, deviceScaleFactor: dsf, locale: "en-GB", timezoneId: "Asia/Dubai", reducedMotion: "reduce" });
await ctx.addInitScript(() => { try { if (!localStorage.getItem("signedIn")) { localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", "hr"); } } catch {} });
const p = await ctx.newPage(); const log = [];
const shot = async (name, route) => { await p.waitForTimeout(700); const text = await p.evaluate(() => (document.querySelector("main")?.innerText ?? document.body.innerText).replace(/\s+/g, " ").slice(0, 4000)); await p.screenshot({ path: `${OUT}/${name}.png` }); log.push({ name, route, text }); console.log("ok", name); };
const go = async (h) => { await p.goto(BASE + "/" + h, { waitUntil: "networkidle" }); await p.waitForTimeout(500); };
await go("#/pay-run/fix");
for (let i = 0; i < 2; i++) { await p.getByRole("button", { name: "Enter IBAN" }).first().click(); await p.getByRole("button", { name: "Fill from bank letter" }).click(); await p.getByRole("button", { name: "Save and check" }).click(); await p.waitForTimeout(400); }
await go("#/pay-run/approve");
await p.getByRole("button", { name: /Demo: switch to Khalid Al Nuaimi/ }).click(); await p.waitForTimeout(500);
await p.getByLabel(/I reviewed the changes/).check();
await p.getByRole("button", { name: "Sign off pay run" }).click();
await p.getByRole("button", { name: "Sign off anyway" }).click();
await p.getByText("Sign-off recorded").waitFor({ timeout: 8000 });
await shot("L8-signed", "#/pay-run/approve");
for (const [name, route, acts] of list) {
  try {
    await go(route);
    for (const a of acts ?? []) {
      if (a[0] === "click") await p.getByRole(a[1], { name: new RegExp(a[2], "i") }).first().click({ timeout: 4000 });
      else if (a[0] === "text") await p.getByText(a[1]).first().click({ timeout: 4000 });
      else if (a[0] === "bottom") await p.evaluate("document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+50&&['auto','scroll'].includes(getComputedStyle(e).overflowY))e.scrollTop=e.scrollHeight});window.scrollTo(0,document.body.scrollHeight)");
      else if (a[0] === "scroll") await p.evaluate((y) => { document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+50&&['auto','scroll'].includes(getComputedStyle(e).overflowY))e.scrollTop=y}); window.scrollTo(0, y); }, a[1]);
      else if (a[0] === "wait") await p.waitForTimeout(a[1]);
      await p.waitForTimeout(500);
    }
    await shot(name, route);
  } catch (e) { console.log("FAIL", name, String(e).split("\n")[0].slice(0, 140)); }
}
fs.writeFileSync(`${OUT}/log.json`, JSON.stringify(log, null, 1)); await b.close();
