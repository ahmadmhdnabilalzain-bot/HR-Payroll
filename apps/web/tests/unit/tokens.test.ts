import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readThemes, THEMES, type Theme } from "../../scripts/contrast";
import { readWeb } from "../helpers/files";

/**
 * Visual v2 (LEDGER 29) replaced "ink, paper and grey only" with an
 * ink-and-paper base plus one brand accent, status colours and a chart
 * palette. These tests hold the new system as tightly as the old test
 * held the old one: the base stays ink and paper, there is exactly one
 * accent family, the greys stay grey, no purple or magenta exists
 * anywhere, status keeps one meaning per name, and the chart palette
 * passes its separation check. Contrast pairs for all four themes are
 * in tests/unit/contrast.test.ts.
 */
const css = readWeb("src/theme/tokens.css");
const sets = readThemes(css);

function hsl(hex: string): { h: number; s: number; l: number } {
  const [r = 0, g = 0, b = 0] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const raw = max === r ? ((g - b) / d) % 6
    : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (raw * 60 + 360) % 360, s, l };
}

const spread = (hex: string): number => {
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return Math.max(...ch) - Math.min(...ch);
};

const of = (theme: Theme, name: string): string => {
  const v = sets[theme][`--color-${name}`];
  if (v === undefined) throw new Error(`${theme}: no --color-${name}`);
  return v;
};

/** The one accent family: a deep green with a little blue in it. */
const ACCENT = ["accent", "accent-hover", "accent-press", "accent-text",
  "accent-soft", "accent-tint", "accent-line", "focus", "bar-1",
  "chart-1"];
const RAMP = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]
  .map((n) => `viridian-${n}`);
/** Greys stay grey: almost no hue. */
const GREYS = ["grey-100", "grey-200", "grey-300", "grey-500",
  "grey-700", "text", "text-muted", "text-faint", "border", "divider",
  "divider-strong", "bg", "surface", "surface-2", "raised", "trace",
  "bar-2", "bar-3", "bar-4", "ribbon", "ink", "brand"];
/** Each status keeps to its own part of the colour wheel. */
const STATUS: Record<string, [number, number]> = {
  positive: [100, 150], attention: [28, 50], critical: [0, 12],
  info: [205, 220],
};

describe("tokens (Visual v2)", () => {
  it("keeps the ink and paper base", () => {
    expect(of("light", "bg")).toBe("#f4f6f8");
    expect(of("light", "ink")).toBe("#10151c");
    expect(of("light", "brand")).toBe("#10151c");
    expect(of("dark", "ink")).toBe("#f4f6f8");
    expect(of("light", "cine-ink")).toBe("#10151c");
    expect(of("light", "cine-paper")).toBe("#f4f6f8");
  });

  it("has one accent family, a deep blue-green, in every theme", () => {
    const off = THEMES.flatMap((t) => [...ACCENT, ...RAMP]
      .filter((k) => {
        const { h } = hsl(of(t, k));
        return h < 150 || h > 180;
      }).map((k) => `${t}: ${k} ${of(t, k)}`));
    expect(off).toEqual([]);
  });

  it("the accent fill is deep in light themes and light in dark", () => {
    expect(hsl(of("light", "accent")).l).toBeLessThan(0.3);
    expect(hsl(of("sunlit", "accent")).l).toBeLessThan(0.3);
    expect(hsl(of("dark", "accent")).l).toBeGreaterThan(0.5);
    expect(hsl(of("oled", "accent")).l).toBeGreaterThan(0.5);
  });

  it("the ramp runs light to dark without a break", () => {
    const l = RAMP.map((k) => hsl(of("light", k)).l);
    expect(l.every((v, i) => i === 0 || v < (l[i - 1] ?? 1))).toBe(true);
  });

  it("greys carry almost no hue", () => {
    const off = THEMES.flatMap((t) => GREYS
      .filter((k) => spread(of(t, k)) > 28)
      .map((k) => `${t}: ${k} ${of(t, k)}`));
    expect(off).toEqual([]);
  });

  it("each status colour stays in its own hue band", () => {
    const off = THEMES.flatMap((t) => Object.entries(STATUS)
      .filter(([k, [lo, hi]]) => {
        const { h } = hsl(of(t, k));
        return h < lo || h > hi;
      }).map(([k]) => `${t}: ${k} ${of(t, k)}`));
    expect(off).toEqual([]);
  });

  it("no purple, violet or magenta anywhere (hue 262 to 345)", () => {
    const off = THEMES.flatMap((t) => Object.entries(sets[t])
      .filter(([, v]) => /^#[0-9a-f]{6}$/i.test(v))
      .filter(([, v]) => {
        const { h, s } = hsl(v);
        return s > 0.12 && h > 262 && h < 345;
      }).map(([k, v]) => `${t}: ${k} ${v}`));
    expect(off).toEqual([]);
  });

  it("the older status names equal the new ones", () => {
    const same: [string, string][] = [["danger", "critical"],
      ["danger-soft", "critical-tint"], ["warning", "attention"],
      ["warning-bg", "attention-tint"], ["success", "positive"],
      ["success-soft", "positive-tint"]];
    const off = THEMES.flatMap((t) => same
      .filter(([a, b]) => of(t, a) !== of(t, b))
      .map(([a, b]) => `${t}: ${a} is not ${b}`));
    expect(off).toEqual([]);
  });

  it("every theme defines every Visual v2 token", () => {
    const names = [...ACCENT, "on-accent", "raised", "chart-grid",
      "chart-axis",
      ...Object.keys(STATUS).flatMap((k) => [k, `${k}-line`,
        `${k}-tint`]),
      ...[1, 2, 3, 4, 5, 6].map((n) => `chart-${n}`),
      ...[1, 2, 3, 4, 5].map((n) => `chart-seq-${n}`),
      ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => [`avatar-${n}`,
        `avatar-ink-${n}`])];
    for (const t of THEMES) {
      for (const n of names) expect(of(t, n)).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("the dark themes lift with a hairline, not a black shadow", () => {
    for (const t of ["dark", "oled"]) {
      const at = css.indexOf(`:root[data-theme="${t}"] {`);
      const body = css.slice(at, css.indexOf("\n}", at));
      expect(body).toMatch(/--elev-1: 0 0 0 1px var\(--color-/);
      expect(body).toMatch(/--card-line: var\(--color-/);
    }
  });

  it("the chart palette passes the separation check", () => {
    const run = spawnSync(process.execPath,
      [join(process.cwd(), "../../scripts/palette-check.mjs")],
      { encoding: "utf8" });
    expect(run.stdout).toContain("4 themes, 0 failing");
    expect(run.status).toBe(0);
  });
});
