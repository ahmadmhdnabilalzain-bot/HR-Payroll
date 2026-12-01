// Capture product screens from the served demo (fictional company: Zarqan Demo Bank), as the films use them.
//   node capture.mjs <shots.json> [name,name]     BASE defaults to http://localhost:4190
// Out: kit/public/cap/<name>.png (1440x900 at device scale 2) and kit/public/cap1x/<name>.jpg (1440 wide).
// The demo is the product branch claude/integration-wave8 built with `pnpm --filter @payroll/web build` and served
// with `vite preview --port 4190`. Nothing is drawn for the film: every picture is the running product.
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const HERE = path.dirname(fileURLToPath(import.meta.url)), PUB = process.env.CAP_PUB ?? path.resolve(HERE, "../../kit/public");
const BASE = process.env.BASE ?? "http://localhost:4190", SHOTS = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), only = process.argv[3]?.split(",");
fs.mkdirSync(`${PUB}/cap`, { recursive: true }); fs.mkdirSync(`${PUB}/cap1x`, { recursive: true });
const b = await chromium.launch(); const texts = {};
for (const s of SHOTS) {
  if (only && !only.includes(s.name)) continue;
  const vp = s.vp ?? [1440, 900];
  const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: Number(process.env.DSF ?? 2), locale: "en-GB", timezoneId: "Asia/Dubai", reducedMotion: "reduce" });
  await ctx.addInitScript((r) => { try { localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", r); } catch {} }, s.role ?? "gm");
  const p = await ctx.newPage();
  try {
    await p.goto(BASE + "/" + (s.route ?? ""), { waitUntil: "networkidle" }); await p.waitForTimeout(900);
    for (const a of s.acts ?? []) {
      if (a[0] === "click") await p.getByRole(a[1], { name: new RegExp(a[2], "i") }).first().click({ timeout: 4000 });
      else if (a[0] === "text") await p.getByText(a[1]).first().click({ timeout: 4000 });
      else if (a[0] === "fill") await p.getByRole(a[1], { name: new RegExp(a[2], "i") }).first().fill(a[3]);
      else if (a[0] === "scroll") await p.evaluate((y) => { for (const m of [document.querySelector("main"), document.scrollingElement, document.body]) m?.scrollTo?.(0, y); }, a[1]);
      else if (a[0] === "scrollTo") await p.getByText(a[1]).first().scrollIntoViewIfNeeded();
      else if (a[0] === "wait") await p.waitForTimeout(a[1]);
      await p.waitForTimeout(450);
    }
    await p.waitForTimeout(400);
    const png = `${PUB}/cap/${s.name}.png`; await p.screenshot({ path: png });
    const small = await ctx.newPage(); await small.setViewportSize({ width: vp[0], height: vp[1] });
    await p.screenshot({ path: `${PUB}/cap1x/${s.name}.jpg`, type: "jpeg", quality: 92, scale: "css" }); await small.close();
    texts[s.name] = (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, " ");
    console.log("ok", s.name);
  } catch (e) { console.log("FAIL", s.name, String(e).split("\n")[0].slice(0, 160)); }
  await ctx.close();
}
const tf = `${HERE}/texts.json`; const old = fs.existsSync(tf) ? JSON.parse(fs.readFileSync(tf, "utf8")) : {};
fs.writeFileSync(tf, JSON.stringify({ ...old, ...texts }, null, 1)); await b.close();
