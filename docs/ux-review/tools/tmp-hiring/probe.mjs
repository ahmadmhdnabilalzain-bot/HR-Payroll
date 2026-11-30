import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const routes = process.argv[2].split(",");
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => { try { localStorage.setItem("opening", "seen"); if (!sessionStorage.getItem("__ux_seeded")) { localStorage.setItem("signedIn", "hr"); sessionStorage.setItem("__ux_seeded", "1"); } } catch {} });
const page = await ctx.newPage();
await page.goto("http://localhost:4317/"); await page.waitForSelector("main");
for (const r of routes) {
  await page.evaluate((x) => { location.hash = x; }, r); await page.waitForTimeout(800);
  const d = await page.evaluate(() => {
    const m = document.querySelector("main"); const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
    const cnt = (arr) => { const o = {}; for (const k of arr) o[k] = (o[k] || 0) + 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => v + "x " + k); };
    const cards = [], bars = [], btns = [], sels = [], pills = [], h2 = [], status = [];
    for (const e of m.querySelectorAll("*")) { if (!vis(e)) continue; const s = getComputedStyle(e); const r = e.getBoundingClientRect();
      if (["DIV", "SECTION", "ARTICLE", "LI", "A", "FIELDSET"].includes(e.tagName) && r.width > 160 && r.height > 50 && (s.borderTopWidth !== "0px" || (s.backgroundColor !== "rgba(0, 0, 0, 0)" && s.backgroundColor !== "rgb(246, 246, 244)"))) cards.push(`r${s.borderTopLeftRadius} b${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor} bg${s.backgroundColor} p${s.paddingTop}/${s.paddingLeft} sh:${s.boxShadow === "none" ? "none" : "yes"}`);
      if (r.height <= 14 && r.height >= 2 && r.width > 40 && s.backgroundColor !== "rgba(0, 0, 0, 0)" && e.children.length <= 3 && !e.innerText?.trim()) bars.push(`h${Math.round(r.height)} r${s.borderTopLeftRadius} bg${s.backgroundColor} cls:${(e.className + "").split("_")[1] || e.tagName}`);
      if (e.tagName === "BUTTON" || (e.tagName === "A" && s.borderTopWidth !== "0px" && r.height > 30)) btns.push(`${e.tagName} h${Math.round(r.height)} r${s.borderTopLeftRadius} f${s.fontSize}/${s.fontWeight} bg${s.backgroundColor} b${s.borderTopWidth} ${s.borderTopColor} px${s.paddingLeft}`);
      if (["SELECT", "INPUT", "TEXTAREA"].includes(e.tagName) && e.type !== "checkbox") sels.push(`${e.tagName} h${Math.round(r.height)} r${s.borderTopLeftRadius} b${s.borderTopWidth} ${s.borderTopColor} app:${s.appearance} f${s.fontSize}`);
      if (e.tagName === "H2" || e.tagName === "H3") h2.push(`${e.tagName} ${s.fontSize}/${s.fontWeight} mt${s.marginTop} mb${s.marginBottom}`);
    }
    const strip = document.querySelector('ul[class*="_tabs_zx20y"]'); let st = null;
    if (strip) { const a = strip.querySelector('[aria-current], a'); const cur = strip.querySelector('[aria-current="page"]') || a; const s = getComputedStyle(cur); st = { n: strip.children.length, cur: `${s.fontSize}/${s.fontWeight} r${s.borderTopLeftRadius} bg${s.backgroundColor} h${Math.round(cur.getBoundingClientRect().height)}`, labels: [...strip.querySelectorAll("a")].map((x) => x.innerText.trim()).join(" | ") }; }
    const desc = m.querySelector("h1")?.closest("header, div")?.parentElement?.querySelector("p"); const ds = desc && getComputedStyle(desc);
    return { cards: cnt(cards), bars: cnt(bars), btns: cnt(btns), inputs: cnt(sels), heads: cnt(h2), strip: st, lede: ds && `${ds.fontSize}/${ds.fontWeight} ${ds.color}`, svgs: [...m.querySelectorAll("svg")].filter((x) => x.getBoundingClientRect().width > 120).length };
  });
  console.log("\n##", r, JSON.stringify(d, null, 0));
}
await browser.close();
