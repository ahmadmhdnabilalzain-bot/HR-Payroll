import { mulDiv } from "../money";
import type { Fils } from "../money";
import {
  type DayrulesDayType,
  type DayrulesPolicy,
} from "./policy";

/** What is known about one day, from the clock (minutes from midnight;
 * a later `out` than 1440 or an `out` before `in` crosses midnight). */
export interface DayrulesFacts {
  dayType: DayrulesDayType;
  inMinute: number | null;
  outMinute: number | null;
  /** The scheduled start and end, for the grace rules; else null. */
  shiftStart?: number | null;
  shiftEnd?: number | null;
  /** The break the clock recorded, for the "clocked" break rule. */
  breakClocked?: number;
  /** Net minutes already counted by a timesheet. When given, the
   * grace and break steps are skipped and in and out only place the
   * night and overtime minutes. */
  workedMinutes?: number | null;
  /** The standard day on this date (a shorter Ramadan day, say); the
   * policy's standard day when left out. */
  standardMinutes?: number;
}

export type DayrulesClass = "absence" | "half" | "below" | "full" | "off";

/** One line of the working: a code and its numbers, never words, so
 * every language can say it. */
export interface DayrulesStep {
  code: "span" | "no-clock" | "grace-in" | "grace-out" | "break" |
    "worked" | "tolerance" | "class" | "off-day" | "overtime-window" |
    "overtime" | "outside" | "night" | "holiday" | "weights";
  vars: Record<string, number | string>;
}

export interface DayrulesResult {
  cls: DayrulesClass;
  standardMinutes: number;
  workedMinutes: number;
  /** Minutes the day is credited with after the tolerance. */
  creditedMinutes: number;
  breakMinutes: number;
  shortfallMinutes: number;
  /** regular + overtime + outside = worked. */
  regularMinutes: number;
  overtimeMinutes: number;
  /** Overtime candidates outside the day type's window: paid as plain
   * minutes, listed so nobody is surprised. */
  outsideWindowMinutes: number;
  nightMinutes: number;
  /** Overtime minutes on a public holiday (also in overtimeMinutes). */
  holidayMinutes: number;
  /** Sum of minute x multiplier, in basis-point minutes. */
  weightedBpsMinutes: number;
  /** The same, in whole minutes (rounded half up). */
  weightedMinutes: number;
  trace: DayrulesStep[];
}

const DAY = 1440;

/** Minutes of [a, b] that fall inside a daily window. */
export function dayrulesOverlap(a: number, b: number, from: number,
  to: number): number {
  if (b <= a) return 0;
  if (from === to) return b - a;
  let sum = 0;
  for (let k = -1; k <= 2; k += 1) {
    const s = k * DAY + from;
    const e = (to > from ? k : k + 1) * DAY + to;
    sum += Math.max(0, Math.min(b, e) - Math.max(a, s));
  }
  return sum;
}

const classOf = (worked: number, std: number, p: DayrulesPolicy):
  DayrulesClass => {
  if (worked >= std) return "full";
  if (worked < p.halfMinMinutes) return "absence";
  if (worked <= p.halfDayMinutes) return "half";
  return "below";
};

/**
 * Classes one day from clock minutes and splits the worked minutes
 * into regular, overtime, night and holiday, with premium-weighted
 * minutes and a step trace. Pure; the policy is the client's own.
 * Multipliers: overtime minutes count at `overtimeBps` (`holidayBps` on
 * a public holiday); every other worked minute counts once; minutes in
 * the night window add `nightBps` on top.
 */
export function dayrulesEvaluate(facts: DayrulesFacts,
  p: DayrulesPolicy): DayrulesResult {
  const trace: DayrulesStep[] = [];
  const std = facts.standardMinutes ?? p.standardMinutes;
  const placed = facts.inMinute !== null && facts.outMinute !== null;
  let a = facts.inMinute ?? 0;
  let b = facts.outMinute ?? 0;
  if (placed && b <= a) b += DAY;
  let br = 0;
  let worked = 0;
  if (facts.workedMinutes !== undefined && facts.workedMinutes !== null) {
    worked = Math.max(0, Math.round(facts.workedMinutes));
    if (placed) trace.push({ code: "span", vars: { from: a, to: b } });
    else trace.push({ code: "no-clock", vars: {} });
  } else if (placed) {
    trace.push({ code: "span", vars: { from: a, to: b } });
    const ss = facts.shiftStart ?? null;
    const se = facts.shiftEnd ?? null;
    if (ss !== null && a > ss && a - ss <= p.graceLateMinutes) {
      trace.push({ code: "grace-in", vars: { minutes: a - ss } });
      a = ss;
    }
    if (se !== null && b < se && se - b <= p.graceEarlyMinutes) {
      trace.push({ code: "grace-out", vars: { minutes: se - b } });
      b = se;
    }
    const span = b - a;
    br = p.breakRule === "none" ? 0
      : p.breakRule === "clocked" ? Math.max(0, facts.breakClocked ?? 0)
        : span >= p.breakAfterMinutes ? p.breakMinutes : 0;
    br = Math.min(br, span);
    trace.push({ code: "break", vars: { minutes: br, rule: p.breakRule } });
    worked = span - br;
  } else {
    trace.push({ code: "no-clock", vars: {} });
  }
  trace.push({ code: "worked", vars: { minutes: worked } });
  const working = facts.dayType === "working";
  let cls: DayrulesClass;
  let credited = worked;
  if (working) {
    const gap = std - worked;
    if (gap > 0 && gap <= p.toleranceMinutes) {
      credited = std;
      trace.push({ code: "tolerance", vars: { minutes: gap } });
    }
    cls = classOf(credited, std, p);
    trace.push({ code: "class", vars: { cls, worked: credited, std } });
  } else {
    cls = worked > 0 ? "full" : "off";
    trace.push({ code: "off-day", vars: { dayType: facts.dayType } });
  }
  // The minutes that are overtime candidates, and where they sit.
  const cand = working ? Math.max(0, worked - std) : worked;
  const w = p.windows[facts.dayType];
  let counted = 0;
  if (cand > 0 && w.on) {
    const inTol = working && cand <= p.toleranceMinutes;
    if (inTol) {
      trace.push({ code: "tolerance", vars: { minutes: cand } });
    } else if (placed) {
      const lo = working ? b - cand : a;
      const hi = b;
      counted = Math.min(cand, dayrulesOverlap(lo, hi, w.from, w.to));
      trace.push({ code: "overtime-window", vars: { from: w.from,
        to: w.to, minutes: counted } });
    } else {
      counted = cand;
      trace.push({ code: "overtime-window", vars: { from: w.from,
        to: w.to, minutes: counted } });
    }
  } else if (cand > 0) {
    trace.push({ code: "overtime-window", vars: { from: w.from, to: w.to,
      minutes: 0 } });
  }
  const outside = cand - counted;
  const regular = worked - cand;
  if (counted > 0) trace.push({ code: "overtime", vars: { minutes: counted,
    bps: facts.dayType === "holiday" ? p.holidayBps : p.overtimeBps } });
  if (outside > 0) trace.push({ code: "outside", vars: { minutes:
    outside } });
  const night = placed
    ? Math.min(worked, dayrulesOverlap(a, b, p.nightFrom, p.nightTo)) : 0;
  if (night > 0) trace.push({ code: "night", vars: { minutes: night,
    bps: p.nightBps } });
  const holidayMin = facts.dayType === "holiday" ? counted : 0;
  if (holidayMin > 0) trace.push({ code: "holiday", vars: { minutes:
    holidayMin } });
  const otBps = facts.dayType === "holiday" ? p.holidayBps : p.overtimeBps;
  const weighted = (regular + outside) * 10000 + counted * otBps +
    night * p.nightBps;
  trace.push({ code: "weights", vars: { bps: weighted } });
  return { cls, standardMinutes: std, workedMinutes: worked,
    creditedMinutes: credited, breakMinutes: br,
    shortfallMinutes: working ? Math.max(0, std - credited) : 0,
    regularMinutes: regular, overtimeMinutes: counted,
    outsideWindowMinutes: outside, nightMinutes: night,
    holidayMinutes: holidayMin, weightedBpsMinutes: weighted,
    weightedMinutes: Math.floor((weighted + 5000) / 10000), trace };
}

/** Days of pay for a number of unjustified absent days, in hundredths
 * of a day (an exact integer). */
export const dayrulesAbsentCentiDays = (absentDays: number,
  p: Pick<DayrulesPolicy, "absentPayCentiDays">): number =>
  Math.max(0, Math.floor(absentDays)) * p.absentPayCentiDays;

/** The pay taken for `centiDays` hundredths of a day at a daily rate;
 * rounded once, half up. */
export const dayrulesAbsentPay = (centiDays: number, dailyRate: Fils):
  Fils => mulDiv(dailyRate, BigInt(centiDays), 100n, "HALF_UP");
