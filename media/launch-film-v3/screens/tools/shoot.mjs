// Capture video-only screens (file:// pages, no server) at 1440x900, device scale 2, one PNG per state.
//   node screens/tools/shoot.mjs [page[:states]] ...      e.g.  node screens/tools/shoot.mjs finance-recon:1-4 pro-case
// With no arguments it shoots every page listed in screens/manifest.d/*.json: { "pages": [{ "page": "finance-recon", "states": 4, "vp": [1440,900] }] }
// Output: $CAP_OUT (default ../kit/public/cap) / v-<page>-s<N>.png
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const req = createRequire(path.resolve(ROOT, "../../../apps/web/package.json"));
const { chromium } = req("@playwright/test");
const OUT = process.env.CAP_OUT ?? path.resolve(ROOT, "../kit/public/cap");
const DSF = Number(process.env.DSF ?? 2);
fs.mkdirSync(OUT, { recursive: true });
const manifest = fs.readdirSync(path.join(ROOT, "manifest.d")).filter((f) => f.endsWith(".json")).sort().flatMap((f) => JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.d", f), "utf8")).pages);
let jobs = [];
const args = process.argv.slice(2);
if (args.length === 0) jobs = manifest.map((m) => ({ ...m, list: Array.from({ length: m.states }, (_, i) => i + 1) }));
else for (const a of args) {
  const [page, st] = a.split(":"); const m = manifest.find((x) => x.page === page) ?? { page, states: 1 };
  let list = Array.from({ length: m.states }, (_, i) => i + 1);
  if (st) { const [lo, hi] = st.split("-").map(Number); list = Array.from({ length: (hi ?? lo) - lo + 1 }, (_, i) => lo + i); }
  jobs.push({ ...m, list });
}
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--hide-scrollbars", "--allow-file-access-from-files"] });
for (const j of jobs) {
  const vp = j.vp ?? [1440, 900];
  const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: DSF, locale: "en-GB", timezoneId: "Asia/Dubai", reducedMotion: "reduce" });
  const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
  for (const s of j.list) {
    await p.goto(pathToFileURL(path.join(ROOT, j.page + ".html")).href + `?s=${s}` + (j.query ? "&" + j.query : ""));
    await p.waitForSelector("html.mf-ready"); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    if (j.scroll) await p.evaluate((y) => window.scrollTo(0, y), j.scroll);
    await p.screenshot({ path: path.join(OUT, `v-${j.page}-s${s}.png`) });
  }
  console.log("ok", j.page, j.list.join(","), errs.length ? "ERR " + errs.join(" | ") : "");
  await ctx.close();
}
await b.close();
