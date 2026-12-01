/**
 * The chart kit's maths: scales, ticks, arcs and bar outlines. Pure,
 * import-free and unit-tested (tests/unit/charts-scale.test.ts), so
 * every chart in ui/charts draws from the same geometry.
 *
 * Angles are in radians, measured clockwise from twelve o'clock, as a
 * reader reads a clock face. Coordinates are SVG user units.
 */

/** One of the six chart colours, --color-chart-N, in fixed order. */
export type ChartColor = 1 | 2 | 3 | 4 | 5 | 6;

/** One value a chart draws: a slice, a bar. */
export interface Datum {
  id: string;
  label: string;
  value: number;
  color?: ChartColor;
}

/** A linear map from a value domain onto a pixel range. */
export function linear(d0: number, d1: number, r0: number, r1: number)
  : (v: number) => number {
  const span = d1 - d0;
  if (span === 0) return () => (r0 + r1) / 2;
  return (v) => r0 + ((v - d0) / span) * (r1 - r0);
}

/** A step of 1, 2, 2.5 or 5 times a power of ten near `raw`. */
function niceStep(raw: number): number {
  if (!(raw > 0) || !Number.isFinite(raw)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / p;
  const m = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return m * p;
}

/**
 * Round ticks covering [lo, hi] in about `count` steps. The first tick
 * is at or under `lo`, the last at or over `hi`; a flat series gets a
 * small range around its value so the line sits mid-plot.
 */
export function niceTicks(lo: number, hi: number, count = 3): number[] {
  let a = Math.min(lo, hi);
  let b = Math.max(lo, hi);
  if (a === b) {
    const pad = Math.abs(a) > 0 ? Math.abs(a) * 0.1 : 1;
    a -= pad;
    b += pad;
    if (lo >= 0 && a < 0) a = 0;
  }
  const step = niceStep((b - a) / Math.max(count, 1));
  const start = Math.floor(a / step) * step;
  const out: number[] = [];
  for (let v = start; v <= b + step * 1e-9; v += step) {
    out.push(Math.round(v / step) * step);
    if (out.length > 50) break;
  }
  if ((out.at(-1) ?? b) < b) out.push(start + out.length * step);
  return out;
}

/** The value domain a bar or area chart draws: zero is always in it. */
export function zeroDomain(values: readonly number[], count = 3)
  : { ticks: number[]; lo: number; hi: number } {
  const lo = Math.min(0, ...values);
  const hi = Math.max(0, ...values);
  const ticks = niceTicks(lo, hi === lo ? lo + 1 : hi, count);
  return { ticks, lo: ticks[0] ?? lo, hi: ticks.at(-1) ?? hi };
}

/**
 * Where each of `n` points sits across [start, end]. In a right-to-
 * left page time runs from the right: the first point is at `end`.
 */
export function pointXs(n: number, start: number, end: number,
  rtl = false): number[] {
  if (n <= 0) return [];
  if (n === 1) return [(start + end) / 2];
  const step = (end - start) / (n - 1);
  return Array.from({ length: n }, (_, i) =>
    rtl ? end - step * i : start + step * i);
}

/** The centre of each of `n` bands across [start, end], mirrored in
 * a right-to-left page; `band` is each band's width. */
export function bands(n: number, start: number, end: number, rtl = false)
  : { centres: number[]; band: number } {
  const band = n > 0 ? (end - start) / n : 0;
  const centres = Array.from({ length: Math.max(n, 0) }, (_, i) => {
    const c = start + band * (i + 0.5);
    return rtl ? start + end - c : c;
  });
  return { centres, band };
}

/** Four significant decimals: short paths, stable snapshots. */
export const r4 = (n: number): number => Math.round(n * 1e4) / 1e4;

export interface Pt {
  x: number;
  y: number;
}

/** A polyline as an SVG path. */
export function linePath(pts: readonly Pt[]): string {
  return pts.map((p, i) => `${i === 0 ? "M" : "L"}${r4(p.x)} ${r4(p.y)}`)
    .join(" ");
}

/** The polyline closed down to `baseY`: the area under a line. */
export function areaPath(pts: readonly Pt[], baseY: number): string {
  const first = pts[0];
  const last = pts.at(-1);
  if (first === undefined || last === undefined) return "";
  return `${linePath(pts)} L${r4(last.x)} ${r4(baseY)} ` +
    `L${r4(first.x)} ${r4(baseY)} Z`;
}

/** A point on a circle at a clock angle. */
export function polar(cx: number, cy: number, r: number, a: number): Pt {
  return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
}

const TAU = Math.PI * 2;

/**
 * An arc along a circle from `a0` to `a1` (clockwise), to be stroked.
 * A full turn is drawn as two halves, since one SVG arc cannot close.
 */
export function arcPath(cx: number, cy: number, r: number, a0: number,
  a1: number): string {
  const sweep = Math.max(0, a1 - a0);
  if (sweep >= TAU - 1e-6) {
    const p = polar(cx, cy, r, a0);
    const q = polar(cx, cy, r, a0 + Math.PI);
    return `M${r4(p.x)} ${r4(p.y)} A${r4(r)} ${r4(r)} 0 1 1 ` +
      `${r4(q.x)} ${r4(q.y)} A${r4(r)} ${r4(r)} 0 1 1 ` +
      `${r4(p.x)} ${r4(p.y)}`;
  }
  const p = polar(cx, cy, r, a0);
  const q = polar(cx, cy, r, a1);
  const large = sweep > Math.PI ? 1 : 0;
  return `M${r4(p.x)} ${r4(p.y)} A${r4(r)} ${r4(r)} 0 ${large} 1 ` +
    `${r4(q.x)} ${r4(q.y)}`;
}

export interface Slice {
  start: number;
  end: number;
  /** The middle of the slice, where its tooltip points. */
  mid: number;
}

/**
 * The slices of a donut: each value's share of the turn, with `gap`
 * radians left empty after each slice (none for a single slice).
 * `equal` gives every slice the same angle whatever its value: the
 * shape a chart keeps while amounts are hidden, which leaks no ratio.
 */
export function slices(values: readonly number[], gap = 0, equal = false)
  : Slice[] {
  const n = values.length;
  if (n === 0) return [];
  const safe = values.map((v) => Math.max(0, Number.isFinite(v) ? v : 0));
  const total = safe.reduce((s, v) => s + v, 0);
  const g = n > 1 ? gap : 0;
  const room = TAU - g * n;
  let at = 0;
  return safe.map((v) => {
    const share = equal || total === 0 ? 1 / n : v / total;
    const span = Math.max(0, room * share);
    const s = { start: at, end: at + span, mid: at + span / 2 };
    at += span + g;
    return s;
  });
}

/** `value` over `max`, held between 0 and 1. */
export function ratio(value: number, max: number): number {
  if (!(max > 0) || !Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value / max));
}

/** Which end of a bar is the data end (rounded): the baseline end
 * stays square. */
export type BarEnd = "top" | "bottom" | "xmax" | "xmin";

/**
 * A bar as a path: a rectangle whose data end has corners of radius
 * `r` and whose baseline end is square. `r` shrinks to fit a thin bar.
 */
export function barPath(x: number, y: number, w: number, h: number,
  r: number, end: BarEnd): string {
  const W = Math.max(0, w);
  const H = Math.max(0, h);
  const across = end === "top" || end === "bottom" ? W : H;
  const along = end === "top" || end === "bottom" ? H : W;
  const k = Math.max(0, Math.min(r, across / 2, along));
  const x1 = x + W;
  const y1 = y + H;
  const n = (v: number): string => String(r4(v));
  const arc = (tx: number, ty: number): string =>
    `A${n(k)} ${n(k)} 0 0 1 ${n(tx)} ${n(ty)}`;
  switch (end) {
    case "top":
      return `M${n(x)} ${n(y1)} L${n(x)} ${n(y + k)} ${arc(x + k, y)} ` +
        `L${n(x1 - k)} ${n(y)} ${arc(x1, y + k)} L${n(x1)} ${n(y1)} Z`;
    case "bottom":
      return `M${n(x1)} ${n(y)} L${n(x1)} ${n(y1 - k)} ` +
        `${arc(x1 - k, y1)} L${n(x + k)} ${n(y1)} ${arc(x, y1 - k)} ` +
        `L${n(x)} ${n(y)} Z`;
    case "xmax":
      return `M${n(x)} ${n(y)} L${n(x1 - k)} ${n(y)} ${arc(x1, y + k)} ` +
        `L${n(x1)} ${n(y1 - k)} ${arc(x1 - k, y1)} L${n(x)} ${n(y1)} Z`;
    case "xmin":
      return `M${n(x1)} ${n(y1)} L${n(x + k)} ${n(y1)} ` +
        `${arc(x, y1 - k)} L${n(x)} ${n(y + k)} ${arc(x + k, y)} ` +
        `L${n(x1)} ${n(y)} Z`;
  }
}

/** The index nearest to pixel `x` among `xs`, or -1 for none. */
export function nearest(xs: readonly number[], x: number): number {
  let best = -1;
  let dist = Infinity;
  xs.forEach((v, i) => {
    const d = Math.abs(v - x);
    if (d < dist) {
      dist = d;
      best = i;
    }
  });
  return best;
}

/** The next active index for a key, or null when the key is not one
 * the chart uses. Arrows follow the screen: in a right-to-left chart
 * the right arrow goes back in time. -1 is "none active". */
export function roveKey(key: string, at: number, n: number, rtl: boolean)
  : number | null {
  if (n <= 0) return null;
  const fwd = rtl ? "ArrowLeft" : "ArrowRight";
  const back = rtl ? "ArrowRight" : "ArrowLeft";
  switch (key) {
    case fwd:
    case "ArrowDown":
      return at < 0 ? 0 : Math.min(n - 1, at + 1);
    case back:
    case "ArrowUp":
      return at < 0 ? n - 1 : Math.max(0, at - 1);
    case "Home":
      return 0;
    case "End":
      return n - 1;
    case "Escape":
      return -1;
    default:
      return null;
  }
}
