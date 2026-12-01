#!/usr/bin/env node
/**
 * Load-performance measure (stage 2 performance gate).
 *
 * Serves apps/web/dist on its own port (SPA fallback, no gzip, like a
 * plain static host), then, for each run, opens a fresh Chromium
 * context (no cache) signed in as HR with the opening seen, applies
 * CDP CPU throttling and times the Home load until the headline net
 * figure is visible. It also records every JS and CSS byte the first
 * load fetched, raw and gzip (level 9), and lists every file in dist.
 *
 *   node scripts/perf-measure.mjs [--port 4431] [--runs 5]
 *       [--cpu 4] [--out <file.json>]
 *
 * Output: a JSON report (stdout, or --out) and a short table. The
 * median of the Home times is the figure to compare; the first-load
 * sizes are the compressed figures a host would send.
 *
 * It never reads or writes the project's data, and it does not build:
 * run `pnpm --filter @payroll/web build` first.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync }
  from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { chromium } from "@playwright/test";

const WEB = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(WEB, "dist");
const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const PORT = Number(arg("port", "4431"));
const RUNS = Number(arg("runs", "5"));
const CPU = Number(arg("cpu", "4"));
const OUT = arg("out", "");
/** The headline figure Home must show (handover section 6). */
const FIGURE = "933,730.94";
const BUDGET_MS = 4000;

const TYPES = { ".js": "text/javascript", ".css": "text/css",
  ".html": "text/html", ".svg": "image/svg+xml", ".json": "application/json",
  ".png": "image/png", ".woff2": "font/woff2", ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json", ".txt": "text/plain" };

if (!existsSync(join(DIST, "index.html"))) {
  console.error("dist/index.html missing: run the build first");
  process.exit(2);
}

/** Static server for dist, with the SPA fallback. */
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(
    new URL(req.url, "http://x").pathname)).replace(/^[\\/]+/, "");
  let file = join(DIST, path);
  if (!file.startsWith(DIST) || !existsSync(file) ||
    statSync(file).isDirectory()) file = join(DIST, "index.html");
  res.writeHead(200, { "content-type":
    TYPES[extname(file)] ?? "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${PORT}/`;

const gz = (buf) => gzipSync(buf, { level: 9 }).length;

/** Every file in dist: raw and gzip size. */
function distTable() {
  const rows = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      const buf = readFileSync(p);
      rows.push({ file: p.slice(DIST.length + 1), raw: buf.length,
        gzip: gz(buf) });
    }
  };
  walk(DIST);
  return rows.sort((a, b) => b.raw - a.raw);
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

const browser = await chromium.launch({
  args: ["--disable-dev-shm-usage"] });

async function oneRun(cpu) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("signedIn", "hr");
      localStorage.setItem("opening", "seen");
    } catch { /* storage blocked: the run shows it */ }
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (cpu > 1) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  }
  const assets = [];
  const pending = [];
  page.on("response", (res) => {
    const url = res.url();
    if (!/\.(js|css)(\?|$)/.test(url)) return;
    pending.push(res.body().then((b) => assets.push({
      file: url.replace(BASE, ""), raw: b.length, gzip: gz(b) }),
    () => undefined));
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message)));
  const started = Date.now();
  await page.goto(BASE, { waitUntil: "commit" });
  const figure = page.getByText(FIGURE).first();
  await figure.waitFor({ state: "visible", timeout: 60000 });
  const ms = Date.now() - started;
  await Promise.allSettled(pending);
  await ctx.close();
  return { ms, assets, errors };
}

// Warm-up run (not counted), so the first counted run is not an
// outlier from the OS page cache or the first browser start.
await oneRun(1);
const runs = [];
for (let i = 0; i < RUNS; i++) {
  const r = await oneRun(CPU);
  runs.push(r);
  console.error(`run ${i + 1}: ${r.ms} ms, ${r.errors.length} page errors`);
}
await browser.close();
server.close();

const first = runs[0].assets;
const dist = distTable();
const sum = (xs, k) => xs.reduce((a, x) => a + x[k], 0);
const report = {
  cpuThrottle: CPU,
  budgetMs: BUDGET_MS,
  figure: FIGURE,
  homeMsRuns: runs.map((r) => r.ms),
  homeMsMedian: median(runs.map((r) => r.ms)),
  pageErrors: runs.reduce((a, r) => a + r.errors.length, 0),
  firstLoad: {
    files: first.length,
    rawBytes: sum(first, "raw"),
    gzipBytes: sum(first, "gzip"),
    list: [...first].sort((a, b) => b.gzip - a.gzip),
  },
  dist: dist,
  distTotals: {
    files: dist.length,
    rawBytes: sum(dist, "raw"),
    gzipBytes: sum(dist, "gzip"),
  },
};
const json = JSON.stringify(report, null, 2);
if (OUT !== "") writeFileSync(OUT, json + "\n");
else process.stdout.write(json + "\n");

const kb = (n) => (n / 1024).toFixed(1);
console.error("");
console.error(`First load: ${report.firstLoad.files} JS/CSS files, ` +
  `${kb(report.firstLoad.rawBytes)} KiB raw, ` +
  `${kb(report.firstLoad.gzipBytes)} KiB gzip`);
console.error(`Home at ${CPU}x CPU: median ${report.homeMsMedian} ms ` +
  `(runs ${report.homeMsRuns.join(", ")}); budget ${BUDGET_MS} ms: ` +
  (report.homeMsMedian < BUDGET_MS ? "within" : "OVER"));
console.error(`Page errors across runs: ${report.pageErrors}`);
