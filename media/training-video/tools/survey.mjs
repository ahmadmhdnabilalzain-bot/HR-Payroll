// Usage: node tools/survey.mjs <role-or-person-id> <hash> [<hash>...]
// Prints headings, buttons, tabs and inputs of each screen, for writing
// chapters against the words that are really on screen.
import { BASE, chromium } from "../lib/config.mjs";

const [role, ...hashes] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, permissions: ["camera", "geolocation"] });
await ctx.addInitScript((r) => { try { if (sessionStorage.getItem("s") === null) { sessionStorage.setItem("s", "1"); localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", r); } } catch {} }, role);
const p = await ctx.newPage();
await p.goto(BASE + "/");
await p.waitForTimeout(800);
for (const h of hashes) {
  await p.evaluate((x) => { location.hash = x; }, h);
  await p.waitForTimeout(1200);
  const d = await p.evaluate(() => {
    const t = (e) => (e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 50);
    const u = (a) => [...new Set(a)].filter(Boolean);
    return {
      h: u([...document.querySelectorAll("h1,h2,h3")].map(t)).filter((x) => !/could not start/.test(x)).slice(0, 14),
      tabs: u([...document.querySelectorAll("[role=tab]")].map(t)).slice(0, 12),
      btn: u([...document.querySelectorAll("main button, main [role=button]")].map(t)).slice(0, 28),
      inp: u([...document.querySelectorAll("main input,main textarea,main select")].map((e) => e.getAttribute("aria-label") || e.name || e.placeholder || e.type)).slice(0, 10),
    };
  });
  console.log(`\n## ${role} ${h}\nH: ${d.h.join(" | ")}\nTABS: ${d.tabs.join(" | ")}\nBTN: ${d.btn.join(" | ")}\nINP: ${d.inp.join(" | ")}`);
}
await b.close();
