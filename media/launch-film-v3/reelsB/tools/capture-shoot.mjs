// node shoot.mjs <list.json> <outdir> <dsf>     list: [[name, role, route, acts?], ...]
import { createRequire } from "node:module"; import fs from "node:fs";
const S = process.env.S; const req = createRequire(S + "/w8/apps/web/package.json"); const { chromium } = req("@playwright/test");
const list = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), OUT = process.argv[3], dsf = Number(process.argv[4] ?? 1); fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--disable-dev-shm-usage", "--hide-scrollbars"] });
const log = [];
for (const [name, role, route, acts, vp] of list) {
  const v = vp ?? [1440, 900];
  const ctx = await b.newContext({ viewport: { width: v[0], height: v[1] }, deviceScaleFactor: dsf, locale: "en-GB", timezoneId: "Asia/Dubai", reducedMotion: "reduce" });
  await ctx.addInitScript((r) => { try { localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", r); } catch {} }, role);
  const p = await ctx.newPage();
  try {
    await p.goto("http://localhost:4190/" + route, { waitUntil: "networkidle" }); await p.waitForTimeout(900);
    for (const a of acts ?? []) {
      if (a[0] === "click") await p.getByRole(a[1], { name: new RegExp(a[2], "i") }).first().click({ timeout: 4000 });
      else if (a[0] === "text") await p.getByText(a[1]).first().click({ timeout: 4000 });
      else if (a[0] === "scroll") await p.evaluate((y) => { for (const m of [document.querySelector("main"), document.scrollingElement, ...document.querySelectorAll("main *")]) { if (m && m.scrollHeight > m.clientHeight + 40) m.scrollTo?.(0, y); } window.scrollTo(0, y); }, a[1]);
      else if (a[0] === "fill") { await p.getByRole(a[1], { name: new RegExp(a[2], "i") }).first().fill(a[3]); }
      else if (a[0] === "key") await p.keyboard.press(a[1]);
      else if (a[0] === "wait") await p.waitForTimeout(a[1]);
      await p.waitForTimeout(500);
    }
    const text = await p.evaluate(() => (document.querySelector("main")?.innerText ?? document.body.innerText).replace(/\s+/g, " ").slice(0, 3000));
    const sh = await p.evaluate(() => { const m = document.querySelector("main"); return m ? [m.scrollHeight, m.clientHeight, document.documentElement.scrollHeight] : []; });
    await p.screenshot({ path: `${OUT}/${name}.png` }); log.push({ name, role, route, text, sh }); console.log("ok", name);
  } catch (e) { console.log("FAIL", name, String(e).split("\n")[0].slice(0, 140)); }
  await ctx.close();
}
fs.writeFileSync(`${OUT}/log.json`, JSON.stringify(log, null, 1)); await b.close();
