// WCAG 2.2 AA contrast for every semantic colour pair, in all four
// themes (light, dark, sunlit, oled). Reads apps/web/src/theme/
// tokens.css, resolves the cascade (the :root set, then the theme's
// own block) and var() aliases, and checks:
//   text pairs 4.5:1, large text 3:1, UI components 3:1.
// Run: node scripts/contrast-themes.mjs   (pnpm lines:test runs it too)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const TOKENS = fileURLToPath(
  new URL("../apps/web/src/theme/tokens.css", import.meta.url));
export const THEMES = ["light", "dark", "sunlit", "oled"];

/** One block per selector: { selector: { "--name": "value" } }. */
export function parseBlocks(css) {
  const out = {};
  for (const m of css.matchAll(/(^|\n)(:root[^{]*)\{([^}]*)\}/g)) {
    const sel = m[2].trim();
    const props = out[sel] ?? (out[sel] = {});
    for (const d of m[3].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      props[d[1]] = d[2].trim().replace(/\s+/g, " ");
    }
  }
  return out;
}

/** The resolved colour map of a theme (aliases followed). */
export function themeColours(css, theme) {
  const blocks = parseBlocks(css);
  const sel = theme === "light" ? null : `:root[data-theme="${theme}"]`;
  const raw = { ...blocks[":root"], ...(sel ? blocks[sel] : {}) };
  const resolve = (v, depth = 0) => {
    const m = /^var\((--[\w-]+)\)$/.exec(v);
    if (m === null) return v;
    if (depth > 8 || raw[m[1]] === undefined) return v;
    return resolve(raw[m[1]], depth + 1);
  };
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    const r = resolve(v);
    if (/^#[0-9a-f]{6}$/i.test(r)) out[k.replace(/^--color-/, "")] = r;
  }
  return out;
}

export function luminance(hex) {
  const ch = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function ratio(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const SURFACES = ["bg", "surface", "surface-2", "grey-100"];
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

/** [foreground, background, minimum ratio, kind]. */
export function pairs() {
  const list = [];
  const add = (fg, bgs, min, kind) =>
    bgs.forEach((bg) => list.push([fg, bg, min, kind]));
  // Body text: 4.5 on every surface it can sit on.
  for (const fg of ["text", "text-muted", "text-faint", "trace",
    "grey-700", "accent", "danger", "success", "warning"]) {
    add(fg, SURFACES, 4.5, "text");
  }
  add("text", ["grey-200", "grey-300", "accent-soft"], 4.5, "text");
  add("text-muted", ["grey-200"], 4.5, "text");
  add("on-accent", ["accent", "accent-hover"], 4.5, "text");
  add("on-ribbon", ["ribbon"], 4.5, "text");
  add("warning", ["warning-bg"], 4.5, "text");
  add("danger", ["danger-soft"], 4.5, "text");
  add("success", ["success-soft"], 4.5, "text");
  // Avatars: the initials wear the tint's own ink; plain ink text
  // reads on every tint as well.
  for (const n of range(8)) {
    add("text", [`avatar-${n}`], 4.5, "text");
    add(`avatar-ink-${n}`, [`avatar-${n}`], 4.5, "text");
  }
  // Visual v2: the accent as text, and each status word on every
  // surface and on its own tint; body text on every tint.
  const V2 = ["bg", "surface", "surface-2", "raised"];
  add("accent-text", [...V2, "accent-soft", "accent-tint"], 4.5, "text");
  add("on-accent", ["accent-press"], 4.5, "text");
  for (const st of ["positive", "attention", "critical", "info"]) {
    add(st, [...V2, `${st}-tint`], 4.5, "text");
    add("text", [`${st}-tint`], 4.5, "text");
    add("text-muted", [`${st}-tint`], 4.5, "text");
  }
  add("text", ["raised", "accent-tint"], 4.5, "text");
  add("text-muted", ["raised", "accent-soft"], 4.5, "text");
  add("chart-axis", ["bg", "surface"], 4.5, "text");
  // Large text (22 px and up, or 17 px bold): 3:1 is the floor; the
  // figure and title tokens are text-coloured, so they pass above.
  add("text-faint", ["bg", "surface"], 3, "large");
  // UI components and graphics: 3:1 against the surface they sit on.
  add("border", SURFACES, 3, "ui");
  add("focus", SURFACES, 3, "ui");
  add("accent", ["bg", "surface"], 3, "ui");
  add("bar-1", ["bg", "surface"], 3, "ui");
  add("bar-2", ["bg", "surface"], 3, "ui");
  add("grey-500", ["bg", "surface"], 3, "ui");
  add("danger", ["bg", "surface"], 3, "ui");
  add("warning", ["bg", "surface"], 3, "ui");
  add("success", ["bg", "surface"], 3, "ui");
  for (const n of range(6)) add(`chart-${n}`, ["bg", "surface"], 3, "ui");
  return list;
}

/** Every failing pair of a theme, as readable strings. */
export function failures(css, theme) {
  const c = themeColours(css, theme);
  const fails = [];
  for (const [fg, bg, min, kind] of pairs()) {
    if (c[fg] === undefined || c[bg] === undefined) {
      fails.push(`${theme}: missing ${fg} or ${bg}`);
      continue;
    }
    const r = ratio(c[fg], c[bg]);
    if (r < min) {
      fails.push(
        `${theme}: ${kind} ${fg} on ${bg} ${r.toFixed(2)} < ${min}`);
    }
  }
  return fails;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const css = readFileSync(TOKENS, "utf8");
  let bad = 0;
  for (const t of THEMES) {
    const f = failures(css, t);
    bad += f.length;
    console.log(`${t}: ${pairs().length - f.length}/${pairs().length} ok`);
    f.forEach((x) => console.log(`  FAIL ${x}`));
  }
  process.exit(bad === 0 ? 0 : 1);
}
