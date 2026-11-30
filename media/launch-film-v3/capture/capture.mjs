// Capture product stills from the built, served demo (fictional company: Zarqan Demo Bank).
//   node capture.mjs [dsf] [name,name,...]        BASE defaults to http://localhost:4190
// Output: $CAP_OUT (default /tmp/claude-0/media/v3/cap) /<name>.png, 1440x900 at the given device scale factor.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire(path.resolve(HERE, "../../../apps/web/package.json"));
const { chromium } = req("@playwright/test");
const BASE = process.env.BASE ?? "http://localhost:4190";
const OUT = process.env.CAP_OUT ?? "/tmp/claude-0/media/v3/cap";
fs.mkdirSync(OUT, { recursive: true });
const dsf = Number(process.argv[2] ?? 2);
const only = process.argv[3] ? process.argv[3].split(",") : null;
const SHOTS = JSON.parse(fs.readFileSync(process.env.SHOTS ?? path.join(HERE, "shots.json"), "utf8"));

const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--disable-dev-shm-usage", "--hide-scrollbars"] });
for (const s of SHOTS) {
  if (only && !only.includes(s.name)) continue;
  const vp = s.vp ?? [1440, 900];
  const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: dsf, locale: "en-GB", timezoneId: "Asia/Dubai", reducedMotion: "reduce" });
  await ctx.addInitScript((c) => { try { localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", c.role); if (c.lang) localStorage.setItem("lang", c.lang); if (c.hide) localStorage.setItem("hideAmounts", "1"); } catch {} }, { role: s.role, lang: s.lang, hide: false });
  const p = await ctx.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 120)));
  try {
    await p.goto(BASE + "/" + (s.route ?? ""), { waitUntil: "networkidle" });
    await p.waitForTimeout(900);
    for (const a of s.acts ?? []) {
      if (a[0] === "click") await p.getByRole(a[1], { name: new RegExp(a[2], "i") }).first().click({ timeout: 4000 });
      else if (a[0] === "text") await p.getByText(a[1]).first().click({ timeout: 4000 });
      else if (a[0] === "goto") await p.evaluate((h) => { location.hash = h; }, a[1]);
      else if (a[0] === "wait") await p.waitForTimeout(a[1]);
      else if (a[0] === "scroll") await p.evaluate((y) => { const m = document.querySelector("main") ?? document.scrollingElement; (m ?? document.body).scrollTo?.(0, y); window.scrollTo(0, y); }, a[1]);
      else if (a[0] === "eval") await p.evaluate(a[1]);
      else if (a[0] === "key") await p.keyboard.press(a[1]);
      await p.waitForTimeout(500);
    }
    await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(OUT, s.name + ".png") });
    console.log("ok", s.name, errs.length ? "ERR " + errs.join("|") : "");
  } catch (e) { console.log("FAIL", s.name, String(e).split("\n")[0].slice(0, 140)); }
  await ctx.close();
}
await b.close();
