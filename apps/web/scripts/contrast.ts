/**
 * Contrast check for theme/tokens.css (WCAG 2.2 AA): text pairs need
 * 4.5, large text and UI parts need 3. It reads the real tokens for
 * all four themes (Paper, Ink, Sunlit, OLED), so a changed grey that
 * breaks a pair fails here. Run `pnpm contrast` for the table; the
 * same pairs run in vitest (tests/unit/contrast.test.ts).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const THEMES = ["light", "dark", "sunlit", "oled"] as const;
export type Theme = (typeof THEMES)[number];
type Tokens = Record<string, string>;

export interface Pair {
  /** What the pair is for, in words. */
  role: string;
  fg: string;
  bg: string;
  need: 3 | 4.5;
}

export interface Result extends Pair {
  theme: Theme;
  ratio: number;
  ok: boolean;
}

const DECL = /(--[a-z0-9-]+):\s*(#[0-9a-f]{6}|var\((--[a-z0-9-]+)\))\s*;/gi;

/** Hex and var() tokens of one `:root...` block. */
function tokensIn(css: string, selector: string): Tokens {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`no block ${selector}`);
  const body = css.slice(start, css.indexOf("\n}", start));
  const out: Tokens = {};
  for (const m of body.matchAll(DECL)) out[m[1] ?? ""] = m[2] ?? "";
  return out;
}

/** Follow `var(--x)` aliases (grey-200 for disabled-bg) to a hex. */
function resolve(t: Tokens): Tokens {
  const hex = (v: string, depth: number): string => {
    const ref = /^var\((--[a-z0-9-]+)\)$/.exec(v)?.[1];
    if (ref === undefined) return v;
    const next = t[ref];
    if (next === undefined || depth > 8) throw new Error(`bad alias ${v}`);
    return hex(next, depth + 1);
  };
  return Object.fromEntries(Object.entries(t)
    .map(([k, v]) => [k, hex(v, 0)]));
}

/** Each theme starts from the light set; only what differs is written
 * in its block (Ink and OLED write everything, Sunlit a part). */
export function readThemes(css: string): Record<Theme, Tokens> {
  const base = tokensIn(css, ":root");
  const sel = (t: Theme): string => `:root[data-theme="${t}"]`;
  const of = (t: Theme): Tokens =>
    resolve({ ...base, ...tokensIn(css, sel(t)) });
  return { light: resolve(base), dark: of("dark"), sunlit: of("sunlit"),
    oled: of("oled") };
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function ratio(a: string, b: string): number {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const T = 4.5;
const U = 3;
const SURFACES = ["bg", "surface", "surface-2"];

const on = (role: string, fg: string, bgs: string[], need: 3 | 4.5)
  : Pair[] => bgs.map((bg) => ({ role, fg, bg, need }));

const V2 = [...SURFACES, "raised"];
const STATUS = ["positive", "attention", "critical", "info"];
const EIGHT = [1, 2, 3, 4, 5, 6, 7, 8];

/** Visual v2 (LEDGER 29): the accent as text, each status word on
 * every surface and on its own tint, body text on every tint, the
 * avatar initials on their tint and the six chart colours. */
const V2_PAIRS: Pair[] = [
  ...on("accent as text (link, selected)", "accent-text",
    [...V2, "accent-soft", "accent-tint"], T),
  ...on("body text on a menu and the accent tints", "text",
    ["raised", "accent-tint"], T),
  ...on("muted text on a menu and the accent tint", "text-muted",
    ["raised", "accent-soft"], T),
  ...STATUS.flatMap((st) => [
    ...on(`${st} word`, st, [...V2, `${st}-tint`], T),
    ...on(`body text on the ${st} tint`, "text", [`${st}-tint`], T),
    ...on(`muted text on the ${st} tint`, "text-muted",
      [`${st}-tint`], T),
  ]),
  ...EIGHT.flatMap((n) => [
    ...on(`avatar ${n} initials`, `avatar-ink-${n}`, [`avatar-${n}`], T),
    ...on(`ink text on avatar ${n}`, "text", [`avatar-${n}`], T),
  ]),
  ...[1, 2, 3, 4, 5, 6].flatMap((n) =>
    on(`chart colour ${n}`, `chart-${n}`, ["surface", "bg"], U)),
  ...on("chart axis words", "chart-axis", ["surface", "bg"], T),
];

/** Every text and surface pair the screens use, by token name. */
export const PAIRS: Pair[] = [
  ...on("body text", "text", [...SURFACES, "grey-100", "grey-200",
    "grey-300", "accent-soft"], T),
  ...on("muted text and decimals", "text-muted", SURFACES, T),
  ...on("quiet text, placeholder", "text-faint", SURFACES, T),
  ...on("grey 700 (secondary, meta)", "grey-700",
    [...SURFACES, "grey-100"], T),
  ...on("ink action label", "on-accent",
    ["accent", "accent-hover", "accent-press"], T),
  ...on("ribbon", "on-ribbon", ["ribbon"], T),
  ...on("danger word", "danger", [...SURFACES, "danger-soft"], T),
  ...on("warning word", "warning", [...SURFACES, "warning-bg"], T),
  ...on("success word", "success", [...SURFACES, "success-soft"], T),
  ...on("info word", "info", SURFACES, T),
  ...on("trace text", "trace", SURFACES, T),
  ...on("disabled control label", "disabled-text", ["disabled-bg"], U),
  ...on("line-strong (control border)", "border", SURFACES, U),
  ...on("focus ring", "focus", SURFACES, U),
  ...on("ink fill (button, active)", "accent", SURFACES, U),
  ...on("chart series 1", "bar-1", ["surface"], U),
  ...on("chart comparison grey", "chart-compare", ["surface"], U),
  ...V2_PAIRS,
];

export function check(css: string): Result[] {
  const sets = readThemes(css);
  return THEMES.flatMap((theme) => PAIRS.map((p) => {
    const get = (n: string): string => {
      const v = sets[theme][`--color-${n}`];
      if (v === undefined) throw new Error(`${theme}: no --color-${n}`);
      return v;
    };
    const r = ratio(get(p.fg), get(p.bg));
    return { ...p, theme, ratio: r, ok: r >= p.need };
  }));
}

export function readTokensCss(): string {
  return readFileSync(
    join(import.meta.dirname, "..", "src", "theme", "tokens.css"), "utf8");
}

/** The report as a Markdown table per theme. */
export function table(rs: Result[]): string {
  const out: string[] = [];
  for (const theme of THEMES) {
    out.push(`## ${theme}`, "",
      "| Pair | Foreground | Background | Ratio | Need | Result |",
      "| --- | --- | --- | ---: | ---: | --- |");
    for (const r of rs.filter((x) => x.theme === theme)) {
      out.push(`| ${r.role} | ${r.fg} | ${r.bg} | ${r.ratio.toFixed(2)} | ` +
        `${r.need} | ${r.ok ? "pass" : "FAIL"} |`);
    }
    out.push("");
  }
  return out.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rs = check(readTokensCss());
  const bad = rs.filter((r) => !r.ok);
  console.log(table(rs));
  console.log(`${rs.length} pairs, ${bad.length} failing`);
  process.exitCode = bad.length > 0 ? 1 : 0;
}
