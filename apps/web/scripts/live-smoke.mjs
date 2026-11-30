#!/usr/bin/env node
/**
 * Live smoke: sweep EVERY route of the app, per role and screen size, and
 * record everything a browser would show a real user as an error.
 *
 *   node scripts/live-smoke.mjs [--base URL] [--roles hr,gm,manager,employee,it]
 *        [--viewports desktop,phone,tablet] [--tablet-sample 60]
 *        [--workers 3] [--settle 650] [--limit N] [--out DIR]
 *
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
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const WEB = fileURLToPath(new URL("..", import.meta.url));
const ROOT = join(WEB, "..", "..");
const DIST = join(WEB, "dist");
const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const ROLES = arg("roles", "hr,gm,manager,employee,it").split(",");
const VIEWPORTS = arg("viewports", "desktop,phone,tablet").split(",");
const TABLET_SAMPLE = Number(arg("tablet-sample", "60"));
const WORKERS = Number(arg("workers", "3"));
const SETTLE = Number(arg("settle", "650"));
const LIMIT = Number(arg("limit", "0"));
/** --routes #/a,#/b : only these routes (a quick re-check of findings). */
const ONLY = arg("routes", "") === "" ? [] : arg("routes", "").split(",");
const PORT = Number(arg("port", "4401"));
const SELFTEST = process.argv.includes("--selftest");
const OUT = arg("out", join(WEB, "e2e-progress"));
let BASE = arg("base", "");

const SIZES = {
  desktop: { width: 1440, height: 900 },
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
};
const ROLE_MENU = {
  gm: /^General manager/, manager: /^Team manager/,
  employee: /^Employee/, it: /^IT manager/,
};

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
    createReadStream(file).pipe(res);
  });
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

async function job(browser, role, vp, routes) {
  const size = SIZES[vp];
  const ctx = await browser.newContext({ viewport: size,
    storageState: { cookies: [], origins: [{ origin: BASE,
      localStorage: [{ name: "opening", value: "seen" },
        { name: "signedIn", value: "hr" }] }] } });
  await ctx.addInitScript(INIT);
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
    if (/ERR_ABORTED/.test(why)) return; // a navigation or media cancel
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

/* ------------------------------- run --------------------------------- */

async function main() {
  if (BASE === "") await serveDist();
  BASE = BASE.replace(/\/+$/, "");
  const all = routesOf();
  const jobs = [];
  for (const role of ROLES) {
    let list = all[role] ?? [];
    if (list.length === 0) { console.error(`no routes for role ${role}`); process.exit(2); }
    if (LIMIT > 0) list = list.slice(0, LIMIT);
    if (ONLY.length > 0) list = list.filter((r) => ONLY.includes(r));
    for (const vp of VIEWPORTS) {
      jobs.push({ role, vp, routes: vp === "tablet" ? spread(list, TABLET_SAMPLE) : list });
    }
  }
  // Big jobs first so the pool ends even.
  jobs.sort((a, b) => b.routes.length - a.routes.length);
  console.log(`live-smoke ${BASE}: ${jobs.length} jobs, ${jobs.reduce((s, j) => s + j.routes.length, 0)} page loads, ${WORKERS} workers`);
  const t0 = Date.now();
  const queue = [...jobs];
  let loads = 0;
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
    for (let j = queue.shift(); j !== undefined; j = queue.shift()) {
      const n = await job(browser, j.role, j.vp, j.routes);
      loads += n;
      console.log(`  done ${j.role} ${j.vp}: ${n}/${j.routes.length} routes, ${findings.length} findings so far, ${Math.round((Date.now() - t0) / 1000)}s`);
    }
    await browser.close();
  }));
  server?.close();

  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "live-smoke.json"), JSON.stringify({ base: BASE,
    roles: ROLES, viewports: VIEWPORTS, loads, findings }, null, 1));
  const by = {};
  for (const f of findings) by[f.cat] = (by[f.cat] ?? 0) + 1;
  console.log(`\n${loads} page loads, ${findings.length} findings`);
  for (const [c, n] of Object.entries(by).sort((a, b) => b[1] - a[1])) console.log(`  ${c}: ${n}`);
  const seen = new Map();
  for (const f of findings) {
    const k = `${f.cat} ${f.cat === "h-overflow" ? f.route : norm(f.msg)}`;
    if (!seen.has(k)) seen.set(k, { ...f, n: 0 });
    seen.get(k).n += 1;
  }
  [...seen.values()].slice(0, 40).forEach((f, i) => console.log(
    `${i + 1}. [${f.cat}] x${f.n} first at ${f.role}/${f.vp}/${f.route}: ${f.msg}${f.src ? `  <- ${f.src}` : ""}`));
  process.exit(findings.length > 0 ? 1 : 0);
}

await main();
