import { adaptersOf, readAdapter, total, type PerfAdapter,
  type PerfCategory, type PerfItem, type PerfReading } from "./adapters";
import type { World } from "./model";

/** A connected adapter and its demo reading. */
export interface Live { ad: PerfAdapter; r: PerfReading }

export const CATS: readonly PerfCategory[] = ["social", "search", "ai"];

/** Only the adapters whose connection is active (made-up figures). */
export function liveOf(w: World, cat: PerfCategory, today: string):
  Live[] {
  return adaptersOf(cat).flatMap((ad) => {
    const on = w.connections.some((c) => c.adapterId === ad.id &&
      c.active);
    const r = on ? readAdapter(ad.id, today) : null;
    return r === null ? [] : [{ ad, r }];
  });
}

export const sumBy = (xs: readonly Live[], m: string): number =>
  xs.reduce((a, x) => a + total(x.r, m), 0);

/** The eight weekly values added across adapters. */
export const sumSeries = (xs: readonly Live[], m: string): number[] =>
  Array.from({ length: 8 }, (_, i) => xs.reduce((a, x) =>
    a + (x.r.series[m]?.[i] ?? 0), 0));

/** Basis points of num over den; null with no base. */
export const rateBp = (num: number, den: number): number | null =>
  den <= 0 ? null : Math.round((num * 10000) / den);

/** A figure in tenths as text: 95 is "9.5". */
export const tenths = (n: number): string =>
  `${Math.floor(n / 10)}.${n % 10}`;

/** Basis points as a percentage with one decimal. */
export function pct(bp: number): string {
  const t = Math.round(Math.abs(bp) / 10);
  return `${bp < 0 ? "-" : ""}${tenths(t)}%`;
}

/** First to last week change of a summed series, in basis points. */
export function growthBp(xs: readonly Live[], m: string):
  { first: number; last: number; bp: number | null } {
  const s = sumSeries(xs, m);
  const first = s[0] ?? 0;
  const last = s.at(-1) ?? 0;
  return { first, last, bp: first === 0 ? null
    : Math.round(((last - first) * 10000) / first) };
}

/** The average position in tenths over every weekly reading. */
export function avgPosition(xs: readonly Live[]): number | null {
  const all = xs.flatMap((x) => x.r.series.position ?? []);
  return all.length === 0 ? null
    : Math.round(all.reduce((a, n) => a + n, 0) / all.length);
}

export interface Ranked { ad: PerfAdapter; item: PerfItem }

/** Every item of the connected adapters, highest value first. */
export const rankItems = (xs: readonly Live[]): Ranked[] =>
  xs.flatMap((x) => x.r.items.map((item) => ({ ad: x.ad, item })))
    .sort((a, b) => b.item.value - a.item.value);

export const hourText = (h: number): string =>
  `${String(h).padStart(2, "0")}:00`;
