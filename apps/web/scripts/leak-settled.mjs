#!/usr/bin/env node
/**
 * Settled leak walk: "Hide amounts" on, route by route, after settling.
 *
 * The leak scan (e2e/leak-scan.spec.ts) reads each route 120 ms after
 * the route changes. A lazily loaded route can show a "Loading"
 * skeleton at that moment, so the scan may find no amounts for the
 * wrong reason. This script waits until each route has SETTLED first:
 * no visible aria-busy="true" element, no visible role="status" element
 * holding the loading label, no network request in flight for 1000 ms,
 * and then a further 300 ms with the same test still passing.
 *
 * Method: serves apps/web/dist (SPA fallback) and signs in with the
 * opening seen (localStorage, as perf-measure.mjs does). It switches
 * "Hide amounts" on through the top-bar button, the same control the
 * spec clicks, and checks aria-pressed. For each route it sets
 * location.hash, waits for settle (30 s limit), then scans the visible
 * text, document title, and attributes of visible elements with the
 * money rules copied from src/ui/moneyScan.ts. The routes are the
 * merged list of e2e/leak-routes.d (the bank, the default tenant) or
 * e2e/leak-routes.t/<tenant>.json, for the chosen role.
 *
 * Limits: the timing uses Date.now(). This is a test tool, not app
 * logic. The viewport is 1280 x 800, not the spec's 1440 x 900. The
 * scan reads text only: it does not hover charts or open explain
 * panels, as the spec does. A route whose network never goes quiet (a
 * long poll or an open stream) fails as "not settled". Roles other
 * than hr are not verified. It does not build: run
 * `pnpm --filter @payroll/web build` first.
 *
 *   node scripts/leak-settled.mjs [--port 4441] [--role hr]
 *       [--tenant bank] [--out <file.json>]
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync }
  from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";

const WEB = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(WEB, "dist");
const E2E = join(WEB, "e2e");
const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const PORT = Number(arg("port", "4441"));
const ROLE = arg("role", "hr");
const TENANT_ARG = arg("tenant", "bank");
const OUT = arg("out", "");
const TENANTS = ["najma", "mirsal", "elnilein"];
const TENANT = TENANT_ARG === "bank" ? null : TENANT_ARG;

/** Settle timing, ms: quiet period, tail check, poll, and the limit. */
const QUIET_MS = 1000;
const TAIL_MS = 300;
const POLL_MS = 100;
const SETTLE_MS = 30000;
/** The first wait after a route change, before the clock starts. */
const LEAD_MS = 200;
/** The loading label (src/i18n/en/common.ts, kit.loading). */
const LOADING = "Loading";

const TYPES = { ".js": "text/javascript", ".css": "text/css",
  ".html": "text/html", ".svg": "image/svg+xml", ".json": "application/json",
  ".png": "image/png", ".woff2": "font/woff2", ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json", ".txt": "text/plain" };

if (!TENANT_ARG || (TENANT !== null && !TENANTS.includes(TENANT))) {
  console.error(`unknown tenant "${TENANT_ARG}"`);
  process.exit(2);
}
if (!existsSync(join(DIST, "index.html"))) {
  console.error("dist/index.html missing: run the build first");
  process.exit(2);
}

/** The leak routes for a tenant, or the bank's merged list (null). */
function leakRoutes(tenant) {
  if (tenant !== null) {
    return JSON.parse(readFileSync(join(E2E, "leak-routes.t",
      `${tenant}.json`), "utf8"));
  }
  const dir = join(E2E, "leak-routes.d");
  const out = {};
  const names = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  // `core` first, then the modules by name; a route counts once.
  names.sort((a, b) => (a === "core.json" ? -1 : b === "core.json" ? 1
    : a.localeCompare(b)));
  for (const f of names) {
    const part = JSON.parse(readFileSync(join(dir, f), "utf8"));
    for (const [seat, routes] of Object.entries(part)) {
      const have = out[seat] ??= [];
      for (const r of routes) if (!have.includes(r)) have.push(r);
    }
  }
  return out;
}

const ROUTES = leakRoutes(TENANT)[ROLE] ?? [];
if (ROUTES.length === 0) {
  console.error(`no leak routes for role "${ROLE}"`);
  process.exit(2);
}

// ---- Money rules: copied from src/ui/moneyScan.ts (keep in step). ----
const AR = "\\u0660-\\u0669\\u06f0-\\u06f9";
const D = `[\\d${AR}]`;

/** A count of share units ("1,550 units"): plainly not an amount. */
const UNITS = `(?![,\\u066c]${D}|[ \\t]units?(?![a-z]))`;

const RULES = [
  ["aed", new RegExp(`(?:AED|\\u062f\\.\\u0625|\\u062f\\u0631\\u0647\\u0645)` +
    `[\\s\\u00a0\\u202f]*[+\\u2212-]?${D}`, "g")],
  // The masker writes "AED ••••••" for any long number: the digits
  // before a mask are the text's own, not an amount.
  ["amount-aed-after", new RegExp(`(?<![\\w.,]|${D} )${D}[\\d,.${AR}]*` +
    `[ \\u00a0\\u202f]*(?:AED|\\u062f\\.\\u0625)` +
    `(?![ \\u00a0\\u202f]*•)`, "g")],
  ["thousands", new RegExp(`(?<![\\d.,])${D}{1,3}(?:[,\\u066c]${D}{3})+` +
    `(?:[.\\u066b]${D}+)?${UNITS}`, "g")],
  // Not a rating ("4.50 out of 5") or a multiplier ("1.25x").
  ["decimal-2", new RegExp(`(?<![\\d.,])${D}{3,}\\.${D}{2}` +
    `(?![\\d%.]|x\\b|\\s*(?:out of|of 5|stars?|days?|hours?|h\\b)|` +
    `\\s+of\\s+${D}+(?:\\.${D}+)?\\s*h\\b)`, "g")],
  // Not a grouped code (IBAN, card, reference), nor a ledger code.
  ["bare-1000", new RegExp("(?<![\\w.,#/:*-]|• |ending |" +
    `[\\da-f]{4}[ \\t]|${D} )${D}{4,}` +
    `(?![\\w.,:/-]|%|[ \\t][\\da-f]{4}\\b|[ \\t][A-Z][a-z]|` +
    `[ \\t](?:h|hrs?|hours?|minutes?|mins?|days?|units?)\\b)`, "g")],
];

/** Fixed wording that carries a number which is not money (copied). */
const NOT_MONEY = [
  /Under AED 10,000|AED 10,000 to 25,000|Over AED 25,000/g,
  new RegExp("أقل من 10,000 درهم|من 10,000 إلى 25,000 درهم|" +
    "أكثر من 25,000 درهم", "g"),
  /Overtime window \d{3,4} to \d{3,4}/g,
  /at most \d+ rows/g, /\blimit=\d+/g,
  /over 1,000,000 characters/g,
  /\d+ min at \d+ basis points|total: \d+ basis-point minutes/g,
  new RegExp("such as 250000 or 250000\\.50|" +
    "مثل 250000 أو 250000\\.50", "g"),
  /Example: social reach below 8,000|Social reach is below 8,000/g,
  new RegExp("مثال: الوصول الاجتماعي " +
    "أقل من 8,000", "g"),
  /the AED 20,000 threshold/g,
  new RegExp("وحد 20,000 درهم", "g"),
];

/** A bare four-digit number that is plainly a year. */
const YEAR = /^(?:19|20)\d\d$/;

/** The unmasked figures in `text`, as [rule, match] pairs. */
function findMoney(raw) {
  const text = NOT_MONEY.reduce((t, re) => t.replace(re, " "), raw);
  const out = [];
  for (const [rule, re] of RULES) {
    for (const m of text.matchAll(re)) {
      if (rule === "bare-1000" && YEAR.test(m[0])) continue;
      out.push([rule, m[0]]);
    }
  }
  return out;
}

// ---- Static server: copied from scripts/perf-measure.mjs. ----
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
const START = TENANT === null ? BASE : `${BASE}?tenant=${TENANT}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Loading markers now on screen: [] when none. */
async function busyNow(page) {
  try {
    return await page.evaluate((label) => {
      const shown = (el) => el.getClientRects().length > 0;
      const hits = [];
      for (const el of document.querySelectorAll('[aria-busy="true"]')) {
        if (shown(el)) hits.push(`aria-busy ${el.tagName.toLowerCase()}`);
      }
      for (const el of document.querySelectorAll('[role="status"]')) {
        if (shown(el) && (el.textContent ?? "").includes(label)) {
          hits.push(`status "${label}"`);
        }
      }
      return hits.slice(0, 3);
    }, LOADING);
  } catch {
    return ["page not readable (navigating)"];
  }
}

/** Waits until the route has settled, or the limit passes. */
async function settle(page, pending, t0) {
  let quietAt = null;
  while (Date.now() - t0 < SETTLE_MS) {
    const clean = (await busyNow(page)).length === 0 && pending() === 0;
    if (!clean) {
      quietAt = null;
    } else {
      quietAt ??= Date.now();
      if (Date.now() - quietAt >= QUIET_MS) {
        await sleep(TAIL_MS);
        if ((await busyNow(page)).length === 0 && pending() === 0) {
          return { settled: true, waitedMs: Date.now() - t0, busy: [] };
        }
        quietAt = null;
      }
    }
    await sleep(POLL_MS);
  }
  return { settled: false, waitedMs: Date.now() - t0,
    busy: await busyNow(page), pending: pending() };
}

/** All text a viewer could read now: visible elements only. */
async function visibleText(page) {
  return page.evaluate(() => {
    const shown = (el) => el.getClientRects().length > 0;
    const out = [document.title, document.body.innerText];
    const attrs = ["aria-label", "title", "alt", "placeholder",
      "aria-valuetext", "aria-description", "data-tip", "data-label"];
    for (const el of document.querySelectorAll("*")) {
      if (!shown(el)) continue;
      for (const a of attrs) {
        const v = el.getAttribute(a);
        if (v) out.push(v);
      }
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
        || el instanceof HTMLSelectElement) out.push(el.value);
      if (el instanceof SVGElement) {
        const t = el.textContent;
        if (t && el.children.length === 0) out.push(t);
      }
    }
    return out;
  });
}

/** The distinct money matches on the screen right now. */
async function amountsNow(page) {
  const found = new Set();
  for (const text of await visibleText(page)) {
    for (const [, hit] of findMoney(text)) found.add(hit);
  }
  return [...found];
}

const browser = await chromium.launch({
  args: ["--disable-dev-shm-usage"] });
const rows = [];
let failed = 0;
try {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript((role) => {
    try {
      localStorage.setItem("signedIn", role);
      localStorage.setItem("opening", "seen");
    } catch { /* storage blocked: the run shows it */ }
  }, ROLE);
  const page = await ctx.newPage();
  // In-flight requests, counted from before the first navigation.
  let inFlight = 0;
  const done = () => { inFlight = Math.max(0, inFlight - 1); };
  page.on("request", () => { inFlight++; });
  page.on("requestfinished", done);
  page.on("requestfailed", done);

  await page.goto(START);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  const hide = page.getByRole("button", { name: /Hide amounts|Show amounts/ })
    .first();
  if ((await hide.getAttribute("aria-pressed")) !== "true") {
    await hide.click();
  }
  await expect(hide).toHaveAttribute("aria-pressed", "true",
    { timeout: 5000 });

  for (const route of ROUTES) {
    const t0 = Date.now();
    await page.evaluate((h) => { location.hash = h; }, route);
    await sleep(LEAD_MS);
    const s = await settle(page, () => inFlight, t0);
    const found = await amountsNow(page);
    const row = { route, settled: s.settled, waitedMs: s.waitedMs,
      busy: s.busy, amounts: found.slice(0, 5), amountCount: found.length };
    rows.push(row);
    const bad = !s.settled || found.length > 0;
    if (bad) failed++;
    const why = !s.settled ? `not settled (${s.busy.join(", ") || "net"})`
      : found.length > 0 ? `amount: ${found.slice(0, 2).join(" | ")}` : "ok";
    console.log(`${bad ? "FAIL" : "ok  "} ${route} ${s.waitedMs} ms ${why}`);
  }
  await ctx.close();
} catch (e) {
  console.error(`FAIL walk stopped: ${String(e.message).slice(0, 300)}`);
  failed = Math.max(failed, 1);
} finally {
  await browser.close();
  server.close();
}

if (OUT !== "") {
  writeFileSync(OUT, JSON.stringify({ role: ROLE,
    tenant: TENANT ?? "bank", viewport: "1280x800", failed,
    routes: rows }, null, 2) + "\n");
}
if (failed > 0) {
  console.log(`FAIL ${failed} of ${rows.length || ROUTES.length} routes: ` +
    "not settled, or an amount shown");
  process.exitCode = 1;
} else {
  console.log(`PASS ${rows.length} routes settled, no amount shown`);
}
