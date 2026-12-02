#!/usr/bin/env node
// Visual v2 chart palette check, for all four themes, on the real
// tokens (apps/web/src/theme/tokens.css).
//
// Categorical (--color-chart-1 to 6, a fixed order):
//   - each colour is 3:1 or more on the card surface and the canvas;
//   - neighbours in the order (1-2, 2-3, ...) are 8 or more apart for
//     protanopia and deuteranopia (the target), and 15 or more for
//     full-colour sight;
//   - any two of the six are 4 or more apart for both kinds of
//     colour-blindness and 9 or more for full-colour sight. Under 8
//     is a floor, legal only because every chart in the kit also
//     carries a legend with words, a gap between marks and a table of
//     its values (never colour alone).
// Sequential (--color-chart-seq-1 to 5): one hue family, lightness
// moves one way by 0.05 or more a step, and the end that is furthest
// from the surface is 3:1 or more on it.
//
// Distance is Euclidean in OKLab x 100; colour-blindness is simulated
// with the Machado, Oliveira and Fernandes (2009) matrices at full
// severity. Run: node scripts/palette-check.mjs (exit 1 on failure).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { themeColours, THEMES, TOKENS } from "./contrast-themes.mjs";

export const NEED = { contrast: 3, adjacentCvd: 8, adjacentSight: 15,
  anyCvd: 4, anySight: 9, seqStep: 0.05 };

const CVD = {
  protan: [[0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};

const linear = (hex) => [1, 3, 5].map((i) => {
  const c = parseInt(hex.slice(i, i + 2), 16) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

function seen(hex, kind) {
  const v = linear(hex);
  if (kind === "sight") return v;
  return CVD[kind].map((r) => Math.min(1, Math.max(0,
    r[0] * v[0] + r[1] * v[1] + r[2] * v[2])));
}

function oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g +
    0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g +
    0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g +
    0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** Distance between two colours as a kind of sight sees them. */
export function distance(a, b, kind = "sight") {
  const x = oklab(seen(a, kind));
  const y = oklab(seen(b, kind));
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

export const lightness = (hex) => oklab(linear(hex))[0];

function luminance(hex) {
  const [r, g, b] = linear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The failures of one theme's palette, as sentences. */
export function checkTheme(colours, theme) {
  const get = (n) => {
    const v = colours[n];
    if (v === undefined) throw new Error(`${theme}: no --color-${n}`);
    return v;
  };
  const fails = [];
  const cat = [1, 2, 3, 4, 5, 6].map((i) => get(`chart-${i}`));
  const cvd = (a, b) => Math.min(distance(a, b, "protan"),
    distance(a, b, "deutan"));
  cat.forEach((c, i) => {
    for (const bg of ["surface", "bg"]) {
      const r = ratio(c, get(bg));
      if (r < NEED.contrast) {
        fails.push(`chart-${i + 1} on ${bg}: ${r.toFixed(2)}:1`);
      }
    }
    for (let j = i + 1; j < cat.length; j += 1) {
      const next = j === i + 1;
      const d = cvd(c, cat[j]);
      const s = distance(c, cat[j]);
      const pair = `chart-${i + 1} and chart-${j + 1}`;
      if (d < (next ? NEED.adjacentCvd : NEED.anyCvd)) {
        fails.push(`${pair}: colour-blind distance ${d.toFixed(1)}`);
      }
      if (s < (next ? NEED.adjacentSight : NEED.anySight)) {
        fails.push(`${pair}: distance ${s.toFixed(1)}`);
      }
    }
  });
  const seq = [1, 2, 3, 4, 5].map((i) => get(`chart-seq-${i}`));
  const steps = seq.slice(1).map((c, i) =>
    lightness(c) - lightness(seq[i]));
  const oneWay = steps.every((d) => d <= -NEED.seqStep) ||
    steps.every((d) => d >= NEED.seqStep);
  if (!oneWay) {
    fails.push(`sequential ramp steps: ${steps.map((d) =>
      d.toFixed(3)).join(", ")}`);
  }
  const far = ratio(seq[4], get("surface"));
  if (far < NEED.contrast) {
    fails.push(`chart-seq-5 on surface: ${far.toFixed(2)}:1`);
  }
  return fails;
}

export function checkAll(css = readFileSync(TOKENS, "utf8")) {
  return THEMES.flatMap((theme) =>
    checkTheme(themeColours(css, theme), theme)
      .map((f) => `${theme}: ${f}`));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const fails = checkAll();
  for (const f of fails) console.log(`FAIL ${f}`);
  console.log(`palette-check: ${THEMES.length} themes, ` +
    `${fails.length} failing`);
  process.exit(fails.length > 0 ? 1 : 0);
}
