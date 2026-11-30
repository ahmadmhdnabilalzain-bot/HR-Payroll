// Discover reachable hash routes for a role. node crawl.mjs hr
import { createRequire } from "node:module";
const req = createRequire("/home/user/HR-Payroll/.claude/worktrees/agent-abf11ad1da45ee638/apps/web/package.json");
const { chromium } = req("@playwright/test");
const role = process.argv[2] ?? "hr";
const BASE = process.env.BASE ?? "http://localhost:4190";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--disable-dev-shm-usage"] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript((r) => { try { localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", r); } catch {} }, role);
const p = await ctx.newPage();
await p.goto(BASE + "/", { waitUntil: "networkidle" });
await p.waitForTimeout(1200);
const hrefs = new Set();
const grab = async () => { for (const h of await p.$$eval("a[href^='#/']", (as) => as.map((a) => a.getAttribute("href")))) hrefs.add(h); };
await grab();
const words = await p.$$eval("header button, header a, nav button", (els) => els.map((e) => e.textContent?.trim()).filter(Boolean));
console.log("words", JSON.stringify([...new Set(words)]));
for (const w of [...new Set(words)].slice(0, 14)) {
  try { await p.getByRole("button", { name: w, exact: true }).first().click({ timeout: 1500 }); await p.waitForTimeout(500); await grab(); await p.keyboard.press("Escape"); } catch {}
}
console.log([...hrefs].sort().join("\n"));
await b.close();
