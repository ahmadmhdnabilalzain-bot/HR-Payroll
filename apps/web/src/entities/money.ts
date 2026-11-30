import { SAMPLE_RATES } from "./data";
import {
  CURRENCIES,
  type Ccy,
  type RateRow,
  type RateVoid,
} from "./types";

/**
 * Money and rates for the group, in integer minor units. A rate is
 * "dirhams for one unit" with six decimals (`rateMicro`); AED is 1. The
 * rounding mode is always HALF_UP and named here, not chosen by callers.
 */
export const MICRO = 1_000_000n;

/** Half-up integer division for a non-negative divisor. */
function divHalfUp(n: bigint, d: bigint): bigint {
  const sign = n < 0n ? -1n : 1n;
  const a = n < 0n ? -n : n;
  return sign * ((2n * a + d) / (2n * d));
}

/** "3.6725" to 3672500n; null when it is not a rate of at most six
 * decimals between 0.000001 and 1,000,000. */
export function parseRate(text: string): bigint | null {
  const m = /^(\d{1,7})(?:\.(\d{1,6}))?$/.exec(text.trim());
  if (m === null) return null;
  const whole = BigInt(m[1] ?? "0");
  const frac = BigInt((m[2] ?? "").padEnd(6, "0") || "0");
  const v = whole * MICRO + frac;
  return v >= 1n && v <= 1_000_000n * MICRO ? v : null;
}

/** 3672500n to "3.6725" (trailing zeros dropped, two decimals kept). */
export function rateText(micro: bigint): string {
  const whole = micro / MICRO;
  const frac = (micro % MICRO).toString().padStart(6, "0")
    .replace(/0+$/, "").padEnd(2, "0");
  return `${String(whole)}.${frac}`;
}

/** The sample rows and the typed rows, voids laid over (the one list
 * every conversion reads). */
export function allRates(c: { rates: readonly RateRow[];
  voids: readonly RateVoid[] }): RateRow[] {
  return [...SAMPLE_RATES, ...c.rates].map((r) => {
    const v = c.voids.find((x) => x.id === r.id);
    return v === undefined ? r : { ...r, voided: { by: v.by, on: v.on,
      reason: v.reason } };
  });
}

export class NoRate extends Error {
  readonly code = "ENTITY_NO_RATE";
  constructor(readonly ccy: Ccy, readonly date: string) {
    super(`No rate for ${ccy} on or before ${date}`);
  }
}

/**
 * The rate in force on a date: the latest dated on or before it that
 * has not been voided; of two on the same date the one typed last. AED
 * is 1 and needs no row. A missing rate is an error, never a guess.
 */
export function rateOn(rates: readonly RateRow[], ccy: Ccy, date: string)
  : RateRow | "aed" {
  if (ccy === "AED") return "aed";
  let best: RateRow | null = null;
  for (const r of rates) {
    if (r.ccy !== ccy || r.voided !== null || r.date > date) continue;
    if (best === null || r.date > best.date ||
      (r.date === best.date && r.id > best.id)) best = r;
  }
  if (best === null) throw new NoRate(ccy, date);
  return best;
}

export const microOf = (r: RateRow | "aed"): bigint =>
  r === "aed" ? MICRO : r.rateMicro;

/** Convert minor units of `from` into `to` through the dirham pivot. */
export function convert(rates: readonly RateRow[], amount: bigint,
  from: Ccy, to: Ccy, date: string): bigint {
  if (from === to) return amount;
  const a = microOf(rateOn(rates, from, date));
  const b = microOf(rateOn(rates, to, date));
  return divHalfUp(amount * a, b);
}

/** One conversion with the working kept, for the explain drawer. */
export interface Converted {
  from: Ccy;
  to: Ccy;
  foreign: bigint;
  base: bigint;
  date: string;
  /** Dirhams per unit of `from`, `to`, and where each came from. */
  fromRate: bigint;
  toRate: bigint;
  fromRow: string | null;
  toRow: string | null;
}

export function convertWithWorking(rates: readonly RateRow[],
  amount: bigint, from: Ccy, to: Ccy, date: string): Converted {
  const f = from === to ? "aed" : rateOn(rates, from, date);
  const t = from === to ? "aed" : rateOn(rates, to, date);
  const fromRate = from === to ? MICRO : microOf(f);
  const toRate = from === to ? MICRO : microOf(t);
  return { from, to, foreign: amount,
    base: from === to ? amount : divHalfUp(amount * fromRate, toRate),
    date, fromRate, toRate,
    fromRow: f === "aed" ? null : f.id, toRow: t === "aed" ? null : t.id };
}

/** Sum of integer amounts. */
export const sum = (xs: readonly bigint[]): bigint =>
  xs.reduce((a, b) => a + b, 0n);

export { CURRENCIES };
