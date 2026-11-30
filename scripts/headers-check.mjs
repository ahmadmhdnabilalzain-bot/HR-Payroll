import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Static check of the response headers in the Render blueprints. It
 * reads the files as text (no yaml package is installed) and needs no
 * browser. The browser side of the CSP is csp-check.mjs; this does not
 * repeat it. Missing recommended headers are warnings, not failures.
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Present today, so a regression fails. */
export const REQUIRED = ["Content-Security-Policy",
  "Strict-Transport-Security", "X-Content-Type-Options",
  "Referrer-Policy", "Permissions-Policy"];
/** Wanted; printed as a warning when absent. */
export const RECOMMENDED = ["X-Frame-Options"];

/** `headers:` entries as { path, name, value } (quotes removed). */
export function parseHeaders(text) {
  const out = [];
  let inside = false;
  let cur = null;
  const unq = (v) => v.trim().replace(/^"(.*)"$/, "$1");
  for (const line of text.split("\n")) {
    if (/^\s*#/.test(line)) continue;
    if (/^\s*headers:\s*$/.test(line)) { inside = true; continue; }
    if (!inside) continue;
    const p = /^\s*-\s*path:\s*(.+)$/.exec(line);
    if (p) { cur = { path: unq(p[1]), name: "", value: "" };
      out.push(cur); continue; }
    const kv = /^\s+(name|value):\s*(.*)$/.exec(line);
    if (kv && cur) { cur[kv[1]] = unq(kv[2]); continue; }
    if (/^\s*\S/.test(line)) inside = false;
  }
  return out;
}

const hasFrame = (hs) => hs.some((h) =>
  h.name.toLowerCase() === "x-frame-options" ||
  (h.name === "Content-Security-Policy" &&
    /frame-ancestors/.test(h.value)));

/** Pure: { missing, warnings } for a header list. */
export function evaluate(headers) {
  const names = new Set(headers.filter((h) => h.path === "/*")
    .map((h) => h.name));
  const missing = REQUIRED.filter((n) => !names.has(n));
  const warnings = RECOMMENDED.filter((n) => !names.has(n));
  if (!hasFrame(headers)) missing.push("frame-ancestors or X-Frame-Options");
  return { missing, warnings: warnings.filter((n) =>
    n !== "X-Frame-Options" || !hasFrame(headers)) };
}

const key = (hs) => JSON.stringify(hs.map((h) =>
  [h.path, h.name, h.value]).sort());

/** Pure: do two header lists match exactly? */
export const sameHeaders = (a, b) => key(a) === key(b);

export function run(files = ["render.yaml", "render.live.yaml"],
  root = ROOT) {
  const errors = [];
  const sets = files.map((f) => {
    const hs = parseHeaders(readFileSync(join(root, f), "utf8"));
    const r = evaluate(hs);
    if (hs.length === 0) errors.push(`${f}: no headers found`);
    for (const m of r.missing) errors.push(`${f}: missing ${m}`);
    for (const w of r.warnings) console.warn(`warning: ${f}: no ${w}`);
    return hs;
  });
  for (let i = 1; i < sets.length; i++) {
    if (!sameHeaders(sets[0], sets[i])) {
      errors.push(`${files[0]} and ${files[i]} headers differ`);
    }
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = run();
  for (const e of errors) console.error(`FAIL: ${e}`);
  if (errors.length > 0) process.exit(1);
  console.log("headers-check: ok (browser CSP check: csp-check.mjs)");
}
