#!/usr/bin/env node
/**
 * Live smoke: sweep EVERY route of the app, per role and screen size, and
 * record everything a browser would show a real user as an error.
 *
 *   node scripts/live-smoke.mjs [--base URL] [--roles hr,gm,manager,employee,it]
 *        [--viewports desktop,phone,tablet] [--tablet-sample 60]
 *        [--workers 3] [--settle 650] [--limit N] [--out DIR]
 *
 * Device matrix (--plan matrix): three engines (Chromium = Chrome/Edge/Android,
 *             Firefox, WebKit = Safari/iOS), Playwright device profiles
 *             (iPhone SE 3rd gen, iPhone 15, iPhone 15 Pro Max, Pixel 7,
 *             Galaxy S24, iPad gen 7, iPad Pro 11, Galaxy Tab S9), desktop
 *             1280x720, 1366x768, 1440x900, 1920x1080 in each engine, colour
 *             scheme dark, reduced motion, forced colours, and on the home
 *             route a fast-3G + 4x CPU slowdown first-load timing (Chromium).
 *             Full route sweep: Chromium 1440x900 and WebKit iPhone 15; the
 *             demo-script routes on every profile. Browsers for Firefox and
 *             WebKit: PLAYWRIGHT_BROWSERS_PATH=/tmp/pw-extra pnpm exec
 *             playwright install firefox webkit && ... install-deps.
 *   --profiles a,b   run named profiles (see PROFILES) over --roles
 *   --route-set all|demo   all = the seat's routes, demo = the 20-minute
 *             demo script's routes
 * --no-compress  serve text assets raw (the default compresses them with br
 *             or gzip like Render does).
 * --serve-only  just serve dist with render.yaml's headers (for other tools).
 * --route-prefix  only routes under these paths (e.g. "#/people,#/entities").
 * --overlap  also report visible buttons/links whose boxes overlap.
 * --routes   only these routes (comma list), for re-checking findings.
 * --base      the site to sweep (the live URL, or a preview). Left out, the
 *             script serves apps/web/dist on --port (4401) with the EXACT
 *             response headers of render.yaml and its /* rewrite (the same
 *             way scripts/csp-check.mjs does), so a local run is
 *             "served like Render".
 * Routes      every route of the seat, read from e2e/leak-routes.d (the
 *             per-module route files the leak scan and the golden text use;
 *             the unit test tests/unit/leak-routes.test.ts keeps them equal
 *             to the app's registry): hr 543, gm 537, manager 182,
 *             employee 108, it 127 at the time of writing.
 * --selftest  adds a deliberate console.error, console.warn, unhandled
 *             rejection, uncaught error, blocked inline script and blocked
 *             request to every page: proves the detectors work. It must
 *             exit 1 and list each category.
 * Sizes       desktop 1440x900, phone 390x844 (every route), tablet 820x1180
 *             (a spread sample of --tablet-sample routes per role).
 * Records, per role + size + route:
 *   console.error, console.warn, uncaught page errors, failed requests,
 *   HTTP responses with status >= 400, Content-Security-Policy violations
 *   (the securitypolicyviolation event and the console line), a page with
 *   no heading or a blank body, horizontal page overflow, and unhandled
 *   promise rejections.
 * Output      DIR/live-smoke.json (every finding) and a summary on stdout.
 * Exit code   1 when anything was found, 0 when nothing was.
 *
 * One browser per worker, one context per (role, size) job; workers run in
 * parallel (default 3, the most this box should hold).
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync,
  statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { brotliCompressSync, constants as zconstants, gzipSync } from "node:zlib";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices, firefox, webkit } from "@playwright/test";

const ENGINES = { chromium, firefox, webkit };

const WEB = fileURLToPath(new URL("..", import.meta.url));
const ROOT = join(WEB, "..", "..");
const DIST = join(WEB, "dist");
const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const ROLES = arg("roles", "hr,gm,manager,employee,it").split(",");
const VIEWPORTS = arg("profiles", arg("viewports", "desktop,phone,tablet")).split(",");
const PLAN = arg("plan", "");
const ROUTE_SET = arg("route-set", "all");
const TABLET_SAMPLE = Number(arg("tablet-sample", "60"));
const WORKERS = Number(arg("workers", "3"));
const SETTLE = Number(arg("settle", "650"));
const LIMIT = Number(arg("limit", "0"));
/** --routes #/a,#/b : only these routes (a quick re-check of findings). */
/** --route-prefix #/people,#/entities : only routes that start with one of these. */
const PREFIX = arg("route-prefix", "") === "" ? [] : arg("route-prefix", "").split(",");
const ONLY = arg("routes", "") === "" ? [] : arg("routes", "").split(",");
const PORT = Number(arg("port", "4401"));
/** --overlap : also report two visible controls whose boxes overlap. */
const OVERLAP = process.argv.includes("--overlap");
/** --no-firefox : leave Firefox out of the matrix plan (owner's decision). */
const NOFF = process.argv.includes("--no-firefox");
const SELFTEST = process.argv.includes("--selftest");
const OUT = arg("out", join(WEB, "e2e-progress"));
let BASE = arg("base", "");

const SIZES_UNUSED = {
  desktop: { width: 1440, height: 900 },
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
};
const ROLE_MENU = {
  gm: /^General manager/, manager: /^Team manager/,
  employee: /^Employee/, it: /^IT manager/,
  finance_officer: /^Finance officer/, accountant: /^Accountant/,
  pro_coordinator: /^PRO coordinator/, office_admin: /^Office admin/,
  compliance_officer: /^Compliance officer/, fleet_manager: /^Fleet manager/,
  recruiter: /^Recruiter/, branch_manager: /^Branch manager/,
  auditor_readonly: /^Auditor/, sales_manager: /^Sales manager/,
  sales_rep: /^Sales rep/, service_manager: /^Service manager/,
  service_agent: /^Service agent/,
};


/* ----------------------- profiles (devices and settings) -------------- */

const dev = (name, engine = null) => {
  const d = devices[name];
  if (d === undefined) throw new Error(`no Playwright device ${name}`);
  const { defaultBrowserType, ...ctx } = d;
  return { engine: engine ?? defaultBrowserType, ctx };
};
const desk = (engine, w, h) => ({ engine, ctx: { viewport: { width: w, height: h } } });
/** name -> { engine, ctx (Playwright context options), then optional
 * perf flags }. The old --viewports names stay: desktop, phone, tablet. */
const PROFILES = {
  desktop: desk("chromium", 1440, 900),
  phone: desk("chromium", 390, 844),
  tablet: desk("chromium", 820, 1180),
};
for (const e of ["chromium", "firefox", "webkit"]) {
  for (const [w, h] of [[1280, 720], [1366, 768], [1440, 900], [1920, 1080]]) {
    PROFILES[`${e} ${w}x${h}`] = desk(e, w, h);
  }
}
for (const n of ["iPhone SE (3rd gen)", "iPhone 15", "iPhone 15 Pro Max",
  "Pixel 7", "Galaxy S24", "iPad (gen 7)", "iPad Pro 11", "Galaxy Tab S9"]) {
  PROFILES[n] = dev(n);
}
/** The same device with a browser setting turned on. */
const withSet = (base, label, ctx) => {
  const b = PROFILES[base];
  PROFILES[`${base} + ${label}`] = { engine: b.engine, ctx: { ...b.ctx, ...ctx } };
};
for (const base of ["chromium 1440x900", "firefox 1440x900", "webkit 1440x900",
  "iPhone 15"]) {
  withSet(base, "dark", { colorScheme: "dark" });
  withSet(base, "reduced-motion", { reducedMotion: "reduce" });
  withSet(base, "forced-colors", { forcedColors: "active" });
}

/** The routes of docs/sales/01-demo-script-20min.md. */
const DEMO_ROUTES = ["#/home", "#/pay-run", "#/pay-run/pay", "#/pay-run/settlements",
  "#/pay-run/recon", "#/pay-run/approve", "#/setup/migration/parallel",
  "#/ledger/journals", "#/ledger/trial", "#/payables/bills",
  "#/payables/payments", "#/payables", "#/crm", "#/crm/templates",
  "#/crm/pipeline", "#/purchase/requisitions", "#/purchase/requisitions/new",
  "#/purchase/orders", "#/purchase/commitments", "#/stock/items",
  "#/stock/valuation", "#/stock/movements", "#/people/hiring/budget",
  "#/people/recruiting", "#/people/recruiting/offers",
  "#/people/recruiting/reports", "#/reports", "#/reports/dashboard-exec",
  "#/reports/variance", "#/reports/audit", "#/insights/import", "#/home"];

/* --------------------------- routes ---------------------------------- */

function routesOf() {
  const dir = join(WEB, "e2e", "leak-routes.d");
  const out = {};
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const part = JSON.parse(readFileSync(join(dir, f), "utf8"));
    for (const [seat, rs] of Object.entries(part)) {
      const have = (out[seat] ??= []);
      for (const r of rs) if (!have.includes(r)) have.push(r);
    }
  }
  return out;
}

/** n routes spread evenly over the list. */
function spread(list, n) {
  if (n >= list.length) return list;
  const out = [];
  for (let i = 0; i < n; i += 1) out.push(list[Math.floor(i * list.length / n)]);
  return out;
}

/* ----------------- serve dist with render.yaml's headers -------------- */

function parseHeaders(yaml) {
  const out = [];
  const lines = yaml.split("\n");
  let at = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (/^\s+headers:\s*$/.test(lines[i])) { at = i; break; }
  }
  if (at < 0) return out;
  let cur = {};
  for (let i = at + 1; i < lines.length; i += 1) {
    const l = lines[i];
    if (/^\s{0,12}\S/.test(l) && !/^\s*-\s*path:|^\s+(name|value):/.test(l)
      && l.trim() !== "") break;
    let m = l.match(/^\s*-\s*path:\s*(.+)$/);
    if (m) { cur = { path: m[1].trim() }; out.push(cur); continue; }
    m = l.match(/^\s+name:\s*(.+)$/);
    if (m) cur.name = m[1].trim();
    m = l.match(/^\s+value:\s*(.+)$/);
    if (m) cur.value = m[1].trim().replace(/^"(.*)"$/, "$1");
  }
  return out.filter((h) => h.name && h.value !== undefined);
}

let server = null;
const zcache = new Map();
const NOCOMPRESS = process.argv.includes("--no-compress");
async function serveDist() {
  if (!existsSync(join(DIST, "index.html"))) {
    console.error("apps/web/dist is missing: run the web build first");
    process.exit(2);
  }
  const headers = parseHeaders(readFileSync(join(ROOT, "render.yaml"), "utf8"));
  if (!headers.some((h) => h.name === "Content-Security-Policy")) {
    console.error("no Content-Security-Policy header in render.yaml");
    process.exit(2);
  }
  const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript",
    ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml",
    ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2",
    ".woff": "font/woff", ".ico": "image/x-icon", ".pdf": "application/pdf",
    ".webmanifest": "application/manifest+json", ".map": "application/json",
    ".txt": "text/plain", ".mp4": "video/mp4", ".webm": "video/webm" };
  server = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    let file = normalize(join(DIST, decodeURIComponent(url.pathname)));
    if (!file.startsWith(DIST)) { res.writeHead(403); res.end(); return; }
    if (!existsSync(file) || statSync(file).isDirectory()) {
      file = join(DIST, "index.html");
    }
    const path = "/" + file.slice(DIST.length + 1);
    for (const h of headers) {
      const p = h.path;
      if (p === "/*" || p === path || (p.endsWith("/*") &&
        path.startsWith(p.slice(0, -1)))) res.setHeader(h.name, h.value);
    }
    res.setHeader("Content-Type", TYPES[extname(file)] ??
      "application/octet-stream");
    // Render compresses text assets (br or gzip) for the browser: do the
    // same here, or first-load timings count the raw 9 MB route chunk.
    const ae = String(req.headers["accept-encoding"] ?? "");
    const text = /\.(js|css|html|json|svg|webmanifest|txt|map)$/.test(file);
    if (text && NOCOMPRESS === false && /\bbr\b|\bgzip\b/.test(ae)) {
      const br = /\bbr\b/.test(ae);
      const key = `${file}:${br ? "br" : "gz"}`;
      if (!zcache.has(key)) {
        const raw = readFileSync(file);
        zcache.set(key, br ? brotliCompressSync(raw, { params: { [zconstants.BROTLI_PARAM_QUALITY]: 5 } }) : gzipSync(raw));
      }
      const body = zcache.get(key);
      res.setHeader("Content-Encoding", br ? "br" : "gzip");
      res.setHeader("Vary", "Accept-Encoding");
      res.setHeader("Content-Length", body.length);
      res.end(body);
      return;
    }
    createReadStream(file).pipe(res);
  });
  // Compress every text asset once, before the first request, so a timing
  // never includes the compression.
  if (!NOCOMPRESS) {
    const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
    for (const f of walk(DIST).filter((x) => /\.(js|css|html|json|svg|webmanifest|txt|map)$/.test(x))) {
      const raw = readFileSync(f);
      zcache.set(`${f}:br`, brotliCompressSync(raw, { params: { [zconstants.BROTLI_PARAM_QUALITY]: 5 } }));
      zcache.set(`${f}:gz`, gzipSync(raw));
    }
  }
  await new Promise((r) => server.listen(PORT, r));
  BASE = `http://localhost:${PORT}`;
}

/* ----------------------------- findings ------------------------------ */

const findings = [];
/** Numbers and ids vary per route; the distinct key ignores them. */
const norm = (s) => String(s).replace(/\s+/g, " ").replace(/\d+/g, "N")
  .slice(0, 220);
function add(f) { findings.push(f); }

const INIT = () => {
  const keep = (k, v) => { (window.__smoke ??= []).push({ k, v: String(v).slice(0, 400) }); };
  document.addEventListener("securitypolicyviolation", (e) => keep("csp",
    `${e.violatedDirective} blocked ${e.blockedURI} at ${e.sourceFile ?? ""}:${e.lineNumber ?? 0}:${e.columnNumber ?? 0} ${e.sample ?? ""}`));
  window.addEventListener("unhandledrejection", (e) => keep("rejection",
    (e.reason && (e.reason.stack || e.reason.message)) || e.reason));
};

const browsers = new Map();
async function browserOf(engine) {
  if (!browsers.has(engine)) {
    browsers.set(engine, await ENGINES[engine].launch(
      engine === "chromium" ? { args: ["--disable-dev-shm-usage"] } : {}));
  }
  return browsers.get(engine);
}

async function job(role, vp, routes) {
  const prof = PROFILES[vp];
  if (prof === undefined) throw new Error(`unknown profile ${vp}`);
  const browser = await browserOf(prof.engine);
  const ctx = await browser.newContext({ ...prof.ctx,
    storageState: { cookies: [], origins: [{ origin: BASE,
      localStorage: [{ name: "opening", value: "seen" },
        { name: "signedIn", value: "hr" }] }] } });
  await ctx.addInitScript(INIT);
  if (OVERLAP) await ctx.addInitScript(() => { window.__overlap = true; });
  if (SELFTEST) {
    await ctx.addInitScript(() => addEventListener("DOMContentLoaded", () => {
      console.error("selftest error"); console.warn("selftest warn");
      Promise.reject(new Error("selftest rejection"));
      const s = document.createElement("script");
      s.textContent = "window.__x = 1"; document.head.appendChild(s);
      fetch("https://example.invalid/x").catch(() => {});
      setTimeout(() => { throw new Error("selftest uncaught"); }, 10);
    }));
  }
  const page = await ctx.newPage();
  let at = "#/(start)";
  const tag = () => ({ role, vp, route: at });
  page.on("console", (m) => {
    const t = m.type();
    if (t !== "error" && t !== "warning") return;
    const loc = m.location();
    const src = loc.url ? `${loc.url.replace(BASE, "")}:${loc.lineNumber}` : "";
    add({ ...tag(), cat: t === "error" ? "console.error" : "console.warn",
      msg: m.text().slice(0, 400), src });
  });
  page.on("pageerror", (e) => add({ ...tag(), cat: "pageerror",
    msg: e.message.slice(0, 400),
    src: (e.stack ?? "").split("\n").slice(1, 3).join(" ").trim().slice(0, 200) }));
  page.on("requestfailed", (r) => {
    const why = r.failure()?.errorText ?? "";
    if (/ERR_ABORTED|NS_BINDING_ABORTED|cancelled|Load request cancelled/i.test(why)) return; // a cancel
    add({ ...tag(), cat: "requestfailed",
      msg: `${r.method()} ${r.url().replace(BASE, "")} ${why}`, src: "" });
  });
  page.on("response", (r) => {
    if (r.status() >= 400) add({ ...tag(), cat: "http>=400",
      msg: `${r.status()} ${r.request().method()} ${r.url().replace(BASE, "")}`, src: "" });
  });
  await page.goto(BASE + "/");
  await page.getByRole("heading", { level: 1 }).first().waitFor({ timeout: 20000 })
    .catch(() => add({ ...tag(), cat: "no-heading", msg: "first load shows no h1", src: "" }));
  if (role !== "hr") {
    await page.getByRole("button", { name: /Signed in as/ }).first().click();
    await page.getByRole("menuitemradio", { name: ROLE_MENU[role] }).first().click();
    await page.waitForTimeout(500);
  }
  let n = 0;
  for (const r of routes) {
    at = r;
    n += 1;
    try {
      await page.evaluate((h) => { location.hash = h; }, r);
      await page.waitForTimeout(SETTLE);
      const got = await page.evaluate(() => {
        const q = window.__smoke ?? [];
        window.__smoke = [];
        const main = document.querySelector("main");
        const text = (main?.innerText ?? document.body.innerText ?? "").trim();
        return {
          q,
          // Visible buttons and links whose boxes cross (not one inside the
          // other): "Group view" over "Add employee" and the like.
          overlaps: !window.__overlap ? [] : (() => {
            const els = [...document.querySelectorAll("main a[href], main button, header a[href], header button, [role=tab], [role=button]")]
              .filter((e) => { const r = e.getBoundingClientRect(); const st = getComputedStyle(e);
                return r.width > 4 && r.height > 4 && st.visibility !== "hidden" && st.display !== "none" && st.opacity !== "0" && e.closest("[aria-hidden=true],[inert]") === null; });
            const out = [];
            for (let i = 0; i < els.length && out.length < 4; i += 1) {
              const a = els[i].getBoundingClientRect();
              for (let j = i + 1; j < els.length; j += 1) {
                if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
                const b = els[j].getBoundingClientRect();
                const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                if (w > 6 && h > 6) {
                  const nm = (e) => `${e.tagName.toLowerCase()} "${(e.innerText || e.getAttribute("aria-label") || "").replace(/\s+/g, " ").slice(0, 24)}"`;
                  out.push(`${nm(els[i])} x ${nm(els[j])} (${Math.round(w)}x${Math.round(h)}px)`);
                  break;
                }
              }
            }
            return out;
          })(),
          heads: document.querySelectorAll("h1, h2, h3, [role=heading]").length,
          len: text.length,
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
          bw: document.body.scrollWidth,
          // The elements that stick out past the right edge and are not
          // inside their own horizontal scroller (the usual culprits).
          wide: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) <= window.innerWidth + 1 ? [] :
            [...document.querySelectorAll("body *")].filter((e) => {
              const r = e.getBoundingClientRect();
              if (r.width === 0 || r.right <= window.innerWidth + 1) return false;
              for (let p = e.parentElement; p !== null; p = p.parentElement) {
                const o = getComputedStyle(p).overflowX;
                if (o === "auto" || o === "scroll" || o === "hidden") return false;
              }
              return getComputedStyle(e).position !== "fixed";
            }).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(" ")[0]} ${Math.round(e.getBoundingClientRect().right)}px: ${(e.innerText ?? "").replace(/\s+/g, " ").slice(0, 30)}`),
        };
      });
      for (const g of got.q) {
        if (g.k === "csp") {
          add({ ...tag(), cat: "csp", msg: g.v, src: "" });
        } else {
          add({ ...tag(), cat: "unhandled-rejection", msg: g.v.split("\n")[0],
            src: g.v.split("\n").slice(1, 3).join(" ").trim().slice(0, 200) });
        }
      }
      for (const o of got.overlaps ?? []) add({ ...tag(), cat: "overlap", msg: o, src: "" });
      if (got.heads === 0) add({ ...tag(), cat: "no-heading", msg: `${got.len} chars of text`, src: "" });
      if (got.len < 20) add({ ...tag(), cat: "blank-body", msg: `${got.len} chars`, src: "" });
      if (Math.max(got.sw, got.bw) > got.iw + 1) {
        add({ ...tag(), cat: "h-overflow",
          msg: `page ${Math.max(got.sw, got.bw)}px wide in ${got.iw}px`,
          src: got.wide.join(" ; ") });
      }
    } catch (e) {
      add({ ...tag(), cat: "pageerror", msg: `sweep step failed: ${String(e).slice(0, 200)}`, src: "" });
      // A crashed page ends this job's session; reopen it and go on.
      break;
    }
  }
  await ctx.close();
  return n;
}

/* ------------------- first-load timing (Chromium only) ---------------- */

const perf = [];
/** Home route, fast-3G network and 4x CPU slowdown: when does the first
 * paper turn into a page (a heading and real text in main)? Budget 4 s. */
async function perfJob(label, network, cpu = 4) {
  const browser = await browserOf("chromium");
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 },
    storageState: { cookies: [], origins: [{ origin: BASE,
      localStorage: [{ name: "opening", value: "seen" }, { name: "signedIn", value: "hr" }] }] } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  let bytes = 0;
  await cdp.send("Network.enable");
  cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; });
  if (network) {
    const n = network === true ? { lat: 562.5, mbps: 1.6 } : network;
    await cdp.send("Network.emulateNetworkConditions", { offline: false,
      latency: n.lat, downloadThroughput: Math.round(n.mbps * 1024 * 1024 / 8 * 0.9),
      uploadThroughput: Math.round(750 * 1024 / 8 * 0.9) });
  }
  if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  const t0 = Date.now();
  let ms = -1;
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => errs.push(`pageerror ${e.message.slice(0, 160)}`));
  await page.goto(BASE + "/", { waitUntil: "commit" });
  for (let i = 0; i < 1500; i += 1) {
    const ok = await page.evaluate(() => {
      const m = document.querySelector("main");
      return m !== null && m.querySelector("h1, h2") !== null && (m.innerText ?? "").trim().length > 60;
    }).catch(() => false);
    if (ok) { ms = Date.now() - t0; break; }
    await page.waitForTimeout(100);
  }
  await ctx.close();
  perf.push({ label, ms, kb: Math.round(bytes / 1024), errs });
  if (ms < 0 || ms > 4000) add({ role: "hr", vp: label, route: "#/home", cat: "slow-first-load",
    msg: ms < 0 ? "no page within 150 s" : `first page after ${ms} ms (budget 4000)`, src: "" });
  for (const e of errs) add({ role: "hr", vp: label, route: "#/home", cat: "console.error", msg: e, src: "" });
}

/* ------------------------------- run --------------------------------- */

const DEMO_ROLES = ["hr", "gm", "it"];

function buildJobs(all) {
  const jobs = [];
  const routesFor = (role, set) => {
    let list = set === "demo" ? DEMO_ROUTES : (all[role] ?? []);
    if (list.length === 0 && (ONLY.length > 0 || PREFIX.length > 0)) return list; // the role does not reach them
    if (list.length === 0) { console.error(`no routes for role ${role}`); process.exit(2); }
    if (LIMIT > 0) list = list.slice(0, LIMIT);
    if (ONLY.length > 0) list = list.filter((r) => ONLY.includes(r));
    if (PREFIX.length > 0) list = list.filter((r) => PREFIX.some((p) => r === p || r.startsWith(p + "/")));
    return list;
  };
  if (PLAN === "perf") return jobs;
  if (PLAN === "matrix") {
    // 1. Full sweep, every role: Chromium desktop and iPhone 15 on WebKit.
    for (const role of ROLES) {
      for (const vp of ["chromium 1440x900", "iPhone 15"]) {
        jobs.push({ role, vp, set: "all", routes: routesFor(role, "all") });
      }
    }
    // 2. Demo-script routes on every device and engine.
    const every = Object.keys(PROFILES).filter((k) => !/ \+ /.test(k) &&
      !["desktop", "phone", "tablet"].includes(k) && !(NOFF && PROFILES[k].engine === "firefox"));
    for (const vp of every) {
      for (const role of DEMO_ROLES) {
        jobs.push({ role, vp, set: "demo", routes: routesFor(role, "demo") });
      }
    }
    // 3. Browser settings (dark, reduced motion, forced colours): demo routes.
    for (const vp of Object.keys(PROFILES).filter((k) => / \+ /.test(k) && !(NOFF && PROFILES[k].engine === "firefox"))) {
      for (const role of ["hr", "gm"]) {
        jobs.push({ role, vp, set: "demo", routes: routesFor(role, "demo") });
      }
    }
    return jobs;
  }
  for (const role of ROLES) {
    const list = routesFor(role, ROUTE_SET);
    if (list.length === 0) continue;
    for (const vp of VIEWPORTS) {
      jobs.push({ role, vp, set: ROUTE_SET, routes: vp === "tablet" ? spread(list, TABLET_SAMPLE) : list });
    }
  }
  return jobs;
}

async function main() {
  if (BASE === "") await serveDist();
  if (process.argv.includes("--serve-only")) {
    console.log(`serving dist like Render at ${BASE} (Ctrl-C to stop)`);
    await new Promise(() => {});
  }
  BASE = BASE.replace(/\/+$/, "");
  const jobs = buildJobs(routesOf());
  // Big jobs first so the pool ends even.
  jobs.sort((a, b) => b.routes.length - a.routes.length);
  console.log(`live-smoke ${BASE}: ${jobs.length} jobs, ${jobs.reduce((s, j) => s + j.routes.length, 0)} page loads, ${WORKERS} workers`);
  const t0 = Date.now();
  const queue = [...jobs];
  const marks = []; // per job: profile, role, set, routes, findings before/after
  let loads = 0;
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    for (let j = queue.shift(); j !== undefined; j = queue.shift()) {
      const before = findings.length;
      const n = await job(j.role, j.vp, j.routes).catch((e) => {
        add({ role: j.role, vp: j.vp, route: "(job)", cat: "job-failed", msg: String(e).slice(0, 300), src: "" });
        return 0;
      });
      loads += n;
      marks.push({ vp: j.vp, role: j.role, set: j.set, routes: j.routes.length, done: n });
      console.log(`  done ${j.vp} / ${j.role} / ${j.set}: ${n}/${j.routes.length} routes, ${findings.length} findings so far, ${Math.round((Date.now() - t0) / 1000)}s`);
    }
  }));
  if (PLAN === "matrix") {
  }
  if (PLAN === "matrix" || PLAN === "perf") {
    await perfJob("chromium fast-3G (1.6 Mbps, 562 ms) + CPU 4x", true);
    await perfJob("chromium slow-4G (6.4 Mbps, 150 ms) + CPU 4x", { lat: 150, mbps: 6.4 });
    await perfJob("chromium 4G (9 Mbps, 170 ms) + CPU 4x", { lat: 170, mbps: 9 });
    await perfJob("chromium CPU 4x only", false);
    await perfJob("chromium no throttle", false, 1);
  }
  for (const b of browsers.values()) await b.close();
  server?.close();

  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "live-smoke.json"), JSON.stringify({ base: BASE,
    roles: ROLES, profiles: VIEWPORTS, plan: PLAN, loads, marks, perf, findings }, null, 1));
  const by = {};
  for (const f of findings) by[f.cat] = (by[f.cat] ?? 0) + 1;
  console.log(`\n${loads} page loads, ${findings.length} findings`);
  for (const [c, n] of Object.entries(by).sort((a, b) => b[1] - a[1])) console.log(`  ${c}: ${n}`);
  if (PLAN === "matrix" || PLAN === "perf") {
    console.log("\nprofile | engine | loads | findings");
    for (const vp of [...new Set(marks.map((m) => m.vp))]) {
      const loadsOf = marks.filter((m) => m.vp === vp).reduce((a, m) => a + m.done, 0);
      const fs = findings.filter((f) => f.vp === vp).length;
      console.log(`${vp} | ${PROFILES[vp]?.engine} | ${loadsOf} | ${fs === 0 ? "PASS" : `FAIL ${fs}`}`);
    }
    for (const p of perf) console.log(`perf ${p.label}: ${p.ms} ms, ${p.kb} KB`);
  }
  const seen = new Map();
  for (const f of findings) {
    const k = `${f.cat} ${f.cat === "h-overflow" ? f.route : norm(f.msg)}`;
    if (!seen.has(k)) seen.set(k, { ...f, n: 0, on: new Set() });
    const e = seen.get(k); e.n += 1; e.on.add(`${f.vp}`);
  }
  [...seen.values()].slice(0, 60).forEach((f, i) => console.log(
    `${i + 1}. [${f.cat}] x${f.n} first at ${f.role}/${f.vp}/${f.route} (on ${[...f.on].slice(0, 4).join(", ")}${f.on.size > 4 ? ", ..." : ""}): ${f.msg}${f.src ? `  <- ${f.src}` : ""}`));
  process.exit(findings.length > 0 ? 1 : 0);
}

await main();
