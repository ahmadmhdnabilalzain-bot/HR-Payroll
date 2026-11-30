#!/usr/bin/env node
/**
 * Served-like-Render CSP check (release gate step d).
 *
 * Serves apps/web/dist with the EXACT response headers that render.yaml
 * sets for hr-payroll-demo-site (read from the file, never copied), with
 * the same SPA rewrite, then drives the main routes in Chromium and
 * fails on ANY Content-Security-Policy violation (the browser's
 * `securitypolicyviolation` event and console messages). It also checks
 * that render.yaml and render.live.yaml carry the same headers.
 *
 *   node scripts/csp-check.mjs [--port 4399] [--roles hr,gm]
 *
 * If the inline pre-paint script in index.html changed, the violation
 * names the hash the browser expects: put it in render.yaml AND
 * render.live.yaml (keep them identical) and run again.
 */
import { createReadStream, existsSync, readFileSync, statSync }
  from "node:fs";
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
const PORT = Number(arg("port", "4399"));
const ROLES = arg("roles", "hr,gm").split(",");

/** The header blocks of the web service: [{path, name, value}]. */
export function parseHeaders(yaml) {
  const out = [];
  const lines = yaml.split("\n");
  let at = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s+headers:\s*$/.test(lines[i])) { at = i; break; }
  }
  if (at < 0) return out;
  let cur = {};
  for (let i = at + 1; i < lines.length; i++) {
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

const yaml = readFileSync(join(ROOT, "render.yaml"), "utf8");
const live = readFileSync(join(ROOT, "render.live.yaml"), "utf8");
const headers = parseHeaders(yaml);
const same = JSON.stringify(headers) === JSON.stringify(parseHeaders(live));
if (!same) {
  console.error("FAIL render.yaml and render.live.yaml headers differ");
  process.exit(1);
}
if (!headers.some((h) => h.name === "Content-Security-Policy")) {
  console.error("FAIL no Content-Security-Policy header in render.yaml");
  process.exit(1);
}
if (!existsSync(join(DIST, "index.html"))) {
  console.error("FAIL apps/web/dist is missing: run the web build first");
  process.exit(1);
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript",
  ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2",
  ".woff": "font/woff", ".ico": "image/x-icon", ".pdf": "application/pdf",
  ".webmanifest": "application/manifest+json", ".map": "application/json",
  ".txt": "text/plain", ".mp4": "video/mp4", ".webm": "video/webm" };

const server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  let file = normalize(join(DIST, decodeURIComponent(url.pathname)));
  if (!file.startsWith(DIST)) { res.writeHead(403); res.end(); return; }
  if (!existsSync(file) || statSync(file).isDirectory()) {
    file = join(DIST, "index.html"); // /* rewrite to /index.html
  }
  const path = "/" + file.slice(DIST.length + 1);
  for (const h of headers) {
    const p = h.path;
    const hit = p === "/*" || p === path || (p.endsWith("/*") &&
      path.startsWith(p.slice(0, -1)));
    if (hit) res.setHeader(h.name, h.value);
  }
  res.setHeader("Content-Type", TYPES[extname(file)] ??
    "application/octet-stream");
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(PORT, r));

const BASE = `http://localhost:${PORT}`;
const violations = [];
const ROUTES = ["#/home", "#/people", "#/pay-run", "#/reports",
  "#/reports/dashboard-hr", "#/reports/dashboard-exec", "#/time",
  "#/requests", "#/setup", "#/finance", "#/recruiting", "#/documents",
  "#/performance", "#/me", "#/messages", "#/tasks", "#/audit"];
const PDF_ROUTES = ["#/reports/dashboard-hr", "#/reports/variance",
  "#/reports/headcount"];

const browser = await chromium.launch({
  args: ["--disable-dev-shm-usage"] });
let pdfs = 0;
async function watch(page, tag) {
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      (window.__csp ??= []).push(`${e.violatedDirective} ${e.blockedURI} ` +
        `${e.sourceFile ?? ""}:${e.lineNumber ?? 0}:${e.columnNumber ?? 0} ` +
        `${e.sample ?? ""}`.slice(0, 200));
    });
  });
  page.on("console", (m) => {
    if (/content security policy|refused to (load|execute|apply)/i
      .test(m.text())) violations.push(`${tag} console: ${m.text()
      .slice(0, 240)}`);
  });
  page.on("pageerror", (e) => {
    if (/content security policy/i.test(e.message)) {
      violations.push(`${tag} pageerror: ${e.message.slice(0, 240)}`);
    }
  });
}
async function drain(page, tag) {
  const got = await page.evaluate(() => window.__csp ?? []);
  for (const g of got) violations.push(`${tag}: ${g}`);
  await page.evaluate(() => { window.__csp = []; });
}

// 1. The opening film: fresh storage, so it plays.
{
  const ctx = await browser.newContext({ acceptDownloads: true,
    viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await watch(page, "opening");
  await page.goto(BASE + "/");
  await page.waitForTimeout(6000);
  await drain(page, "opening");
  await ctx.close();
}
// 2. The routes, per role, with the opening already seen.
for (const role of ROLES) {
  const ctx = await browser.newContext({ acceptDownloads: true,
    viewport: { width: 1280, height: 800 },
    storageState: { cookies: [], origins: [{ origin: BASE,
      localStorage: [{ name: "opening", value: "seen" },
        { name: "signedIn", value: "hr" }] }] } });
  const page = await ctx.newPage();
  await watch(page, role);
  await page.goto(BASE + "/");
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  if (role !== "hr") {
    const name = { gm: /^General manager/, manager: /^Team manager/,
      employee: /^Employee/, it: /^IT manager/ }[role];
    await page.getByRole("button", { name: /Signed in as/ }).first()
      .click();
    await page.getByRole("menuitemradio", { name }).first().click();
    await page.waitForTimeout(400);
  }
  for (const r of ROUTES) {
    await page.evaluate((h) => { location.hash = h; }, r);
    await page.waitForTimeout(700);
    await drain(page, `${role} ${r}`);
  }
  for (const r of PDF_ROUTES) {
    await page.evaluate((h) => { location.hash = h; }, r);
    await page.waitForTimeout(900);
    const btn = page.getByRole("button", { name: /pdf/i }).first();
    if (await btn.count() === 0) continue;
    try {
      const [dl] = await Promise.all([
        page.waitForEvent("download", { timeout: 8000 }),
        btn.click({ timeout: 4000 })]);
      if (dl) pdfs++;
    } catch { /* a PDF that opens in a sheet is checked by drain */ }
    await drain(page, `${role} pdf ${r}`);
  }
  await ctx.close();
}
await browser.close();
server.close();

if (violations.length > 0) {
  console.error(`FAIL ${violations.length} CSP violation(s):`);
  for (const v of [...new Set(violations)].slice(0, 30)) {
    console.error("  " + v);
  }
  process.exit(1);
}
console.log(`PASS zero CSP violations (roles ${ROLES.join(",")}, `
  + `${ROUTES.length} routes each, ${pdfs} PDF download(s), opening film)`);
