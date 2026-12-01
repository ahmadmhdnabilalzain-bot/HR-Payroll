// Print the first text of a list of routes (is the screen built and filled?).   node probe.mjs <role> <route> ...
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript((r) => { try { localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", r); } catch {} }, process.argv[2]);
const p = await ctx.newPage();
for (const h of process.argv.slice(3)) { await p.goto((process.env.BASE ?? "http://localhost:4190") + "/" + h, { waitUntil: "networkidle" }); await p.waitForTimeout(400);
  const t = (await p.evaluate(() => (document.querySelector("main") ?? document.body).innerText)).replace(/\s+/g, " "); const links = await p.$$eval("a[href^='#/']", (as) => [...new Set(as.map((a) => a.getAttribute("href")))].filter((x) => /crm|sales|purchase|stock|payables|quote|invoice|supplier|inventory/.test(x)));
  console.log("==", h, "\n", t.slice(0, Number(process.env.N ?? 700)), "\n LINKS", links.join(" ")); }
await b.close();
