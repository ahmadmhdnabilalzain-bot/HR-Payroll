// Discover the reachable hash routes of the served demo for one role and save a small picture of each.
//   node crawl.mjs <role> <outdir> [max]      BASE defaults to http://localhost:4190
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const role = process.argv[2] ?? "gm", out = process.argv[3], max = Number(process.argv[4] ?? 160), BASE = process.env.BASE ?? "http://localhost:4190";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-GB", timezoneId: "Asia/Dubai", reducedMotion: "reduce" });
await ctx.addInitScript((r) => { try { localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", r); } catch {} }, role);
const p = await ctx.newPage(); const seen = new Set(), queue = [""], log = [];
while (queue.length && seen.size < max) {
  const h = queue.shift(); if (seen.has(h)) continue; seen.add(h);
  try {
    await p.goto(BASE + "/" + h, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
    const name = (h.replace(/^#\//, "").replace(/[^a-z0-9]+/gi, "_") || "home");
    await p.screenshot({ path: `${out}/${name}.jpg`, quality: 60, type: "jpeg" });
    const text = (await p.evaluate(() => document.querySelector("main")?.innerText ?? document.body.innerText)).replace(/\s+/g, " ").slice(0, 400);
    log.push({ route: h, name, text });
    for (const x of await p.$$eval("a[href^='#/']", (as) => as.map((a) => a.getAttribute("href")))) if (!seen.has(x) && !queue.includes(x)) queue.push(x);
  } catch (e) { log.push({ route: h, err: String(e).slice(0, 100) }); }
}
fs.writeFileSync(`${out}/routes.json`, JSON.stringify(log, null, 1)); console.log(seen.size, "routes;", queue.length, "left"); await b.close();
