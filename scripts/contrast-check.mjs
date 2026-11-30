#!/usr/bin/env node
/**
 * WCAG 2.2 AA contrast for all four themes (Paper = light, Ink = dark,
 * Sunlit, OLED), on the real tokens (apps/web/src/theme/tokens.css) and
 * on the concept sheet's tokens (docs/design/concepts/D/contrast.py,
 * run as written). Text needs 4.5:1, borders, focus rings and graphics
 * 3:1. Exit code 1 on any failure.
 *
 *   node scripts/contrast-check.mjs [--md docs/verification/contrast.md]
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CSS = readFileSync(join(ROOT, "apps/web/src/theme/tokens.css"),
  "utf8");
const md = process.argv.indexOf("--md");

function block(selector) {
  const at = CSS.indexOf(`${selector} {`);
  if (at < 0) throw new Error(`no block ${selector}`);
  const body = CSS.slice(at, CSS.indexOf("}", at));
  const out = {};
  for (const m of body.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)) {
    out[m[1]] = m[2];
  }
  return out;
}

const light = block(":root");
const THEMES = {
  light, dark: { ...light, ...block(':root[data-theme="dark"]') },
  sunlit: { ...light, ...block(':root[data-theme="sunlit"]') },
  oled: { ...light, ...block(':root[data-theme="oled"]') },
};
const NAME = { light: "Paper", dark: "Ink", sunlit: "Sunlit", oled: "OLED" };

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const TEXT = [];
for (const fg of ["text", "text-muted", "text-faint", "accent", "trace",
  "danger", "success", "warning"]) {
  for (const bg of ["bg", "surface", "surface-2"]) TEXT.push([fg, bg]);
}
TEXT.push(["warning", "warning-bg"], ["danger", "danger-soft"],
  ["success", "success-soft"], ["on-accent", "accent"],
  ["on-accent", "accent-hover"], ["on-ribbon", "ribbon"]);
const UI = [["border", "surface"], ["border", "bg"], ["focus", "surface"],
  ["focus", "bg"], ["accent", "surface"], ["bar-1", "surface"]];

const lines = ["# Contrast (WCAG 2.2 AA)", ""];
let fails = 0;
for (const [id, tokens] of Object.entries(THEMES)) {
  const bad = [];
  let n = 0;
  for (const [pairs, need] of [[TEXT, 4.5], [UI, 3]]) {
    for (const [fg, bg] of pairs) {
      if (tokens[fg] === undefined || tokens[bg] === undefined) continue;
      n += 1;
      const r = ratio(tokens[fg], tokens[bg]);
      if (r < need) bad.push(`${fg} on ${bg}: ${r.toFixed(2)} (need ${need})`);
    }
  }
  fails += bad.length;
  lines.push(`- ${NAME[id]}: ${n} pairs, ${bad.length === 0 ? "all pass"
    : `${bad.length} fail`}`);
  for (const b of bad) lines.push(`  - FAIL ${b}`);
}

const py = spawnSync("python3", ["-I", join(ROOT,
  "docs/design/concepts/D/contrast.py")], { encoding: "utf8" });
const tail = (py.stdout ?? "").trim().split("\n").pop() ?? "";
const concept = /FAILURES:\s*(\d+)/.exec(tail);
const cf = concept === null ? 1 : Number(concept[1]);
fails += cf;
lines.push(`- Concept D sheet (contrast.py, four themes): ${cf === 0
  ? "all pass" : `${cf} fail`}`);
lines.push("", fails === 0 ? "No failures." : `${fails} failure(s).`);
console.log(lines.join("\n"));
if (md > 0) {
  const f = resolve(process.argv[md + 1]);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, `${lines.join("\n")}\n`);
}
process.exit(fails === 0 ? 0 : 1);
