/**
 * The client's day and overtime policy (task 20, LEA-014 and LEA-019).
 * Every number is the CLIENT's own rule, saved in a versioned setting.
 * Nothing here is claimed to be the law: the sourced statutory values
 * live in the rule packs (rules/time-pack.ts, rules/payroll-pack.ts)
 * and are not read or changed by this file. Whole minutes, basis
 * points and whole hundredths of a day only; no clock is read.
 */

export type DayrulesDayType = "working" | "rest" | "holiday";

export const DAYRULES_DAY_TYPES: readonly DayrulesDayType[] =
  ["working", "rest", "holiday"];

/** The clock window in which overtime counts for one day type. When
 * `on` is false no overtime is counted on that type of day. `from` and
 * `to` are minutes from midnight; `to <= from` crosses midnight; equal
 * values mean the whole day. */
export interface DayrulesWindow {
  on: boolean;
  from: number;
  to: number;
}

/** What is taken off the clocked span as an unpaid break. */
export type DayrulesBreakRule = "none" | "fixed" | "clocked";

export const DAYRULES_BREAK_RULES: readonly DayrulesBreakRule[] =
  ["none", "fixed", "clocked"];

export interface DayrulesPolicy {
  /** The standard day, minutes. */
  standardMinutes: number;
  /** The unpaid break, minutes (the "fixed" rule takes this much). */
  breakMinutes: number;
  /** Below this a day is an absence, minutes. */
  halfMinMinutes: number;
  /** Up to this (from the minimum) a day is a half day, minutes. */
  halfDayMinutes: number;
  /** Days of pay taken for each unjustified absent day, in hundredths
   * of a day (100 = one day). */
  absentPayCentiDays: number;
  windows: Record<DayrulesDayType, DayrulesWindow>;
  /** Total multiplier of overtime minutes on a working or rest day,
   * basis points (12500 = 1.25 times). */
  overtimeBps: number;
  /** Total multiplier of overtime minutes on a public holiday. */
  holidayBps: number;
  /** Extra on minutes inside the night window, basis points added to
   * the minute's own multiplier (2500 = a further quarter). */
  nightBps: number;
  /** The night window, minutes from midnight; `to <= from` crosses
   * midnight. */
  nightFrom: number;
  nightTo: number;
  /** A shortfall or overrun of up to this many minutes is ignored. */
  toleranceMinutes: number;
  /** Arriving up to this late counts as on time; leaving up to this
   * early counts as on time, minutes. */
  graceLateMinutes: number;
  graceEarlyMinutes: number;
  breakRule: DayrulesBreakRule;
  /** The fixed break is taken only when the span reaches this. */
  breakAfterMinutes: number;
}

/** Starting values for the form: the existing absence defaults for the
 * day, and plain placeholders for the premiums that the client must
 * replace. Not a statement of any law. */
export const DAYRULES_DEFAULT_POLICY: DayrulesPolicy = {
  standardMinutes: 480,
  breakMinutes: 60,
  halfMinMinutes: 180,
  halfDayMinutes: 240,
  absentPayCentiDays: 100,
  windows: {
    working: { on: true, from: 1020, to: 1140 },
    rest: { on: true, from: 480, to: 1200 },
    holiday: { on: true, from: 480, to: 1200 },
  },
  overtimeBps: 12500,
  holidayBps: 15000,
  nightBps: 2500,
  nightFrom: 1320,
  nightTo: 240,
  toleranceMinutes: 0,
  graceLateMinutes: 0,
  graceEarlyMinutes: 0,
  breakRule: "fixed",
  breakAfterMinutes: 300,
};

const int = (v: unknown, d: number, lo: number, hi: number): number =>
  typeof v === "number" && Number.isFinite(v)
    ? Math.min(hi, Math.max(lo, Math.round(v))) : d;

const win = (w: Partial<DayrulesWindow> | undefined, d: DayrulesWindow):
  DayrulesWindow => ({ on: w?.on === undefined ? d.on : w.on === true,
  from: int(w?.from, d.from, 0, 1439), to: int(w?.to, d.to, 0, 1439) });

/** A policy with every field a whole number inside its range; a field
 * that is missing or not a number takes the starting value. */
export function dayrulesNormalise(p: Partial<Omit<DayrulesPolicy,
  "windows">> & { windows?: Partial<Record<DayrulesDayType,
  Partial<DayrulesWindow>>> } | undefined): DayrulesPolicy {
  const d = DAYRULES_DEFAULT_POLICY;
  const w = p?.windows;
  const rule = DAYRULES_BREAK_RULES.find((r) => r === p?.breakRule);
  return {
    standardMinutes: int(p?.standardMinutes, d.standardMinutes, 60, 1440),
    breakMinutes: int(p?.breakMinutes, d.breakMinutes, 0, 480),
    halfMinMinutes: int(p?.halfMinMinutes, d.halfMinMinutes, 0, 1440),
    halfDayMinutes: int(p?.halfDayMinutes, d.halfDayMinutes, 0, 1440),
    absentPayCentiDays: int(p?.absentPayCentiDays,
      d.absentPayCentiDays, 0, 1000),
    windows: { working: win(w?.working, d.windows.working),
      rest: win(w?.rest, d.windows.rest),
      holiday: win(w?.holiday, d.windows.holiday) },
    overtimeBps: int(p?.overtimeBps, d.overtimeBps, 10000, 50000),
    holidayBps: int(p?.holidayBps, d.holidayBps, 10000, 50000),
    nightBps: int(p?.nightBps, d.nightBps, 0, 50000),
    nightFrom: int(p?.nightFrom, d.nightFrom, 0, 1439),
    nightTo: int(p?.nightTo, d.nightTo, 0, 1439),
    toleranceMinutes: int(p?.toleranceMinutes, d.toleranceMinutes, 0, 120),
    graceLateMinutes: int(p?.graceLateMinutes, d.graceLateMinutes, 0, 120),
    graceEarlyMinutes: int(p?.graceEarlyMinutes, d.graceEarlyMinutes, 0,
      120),
    breakRule: rule ?? d.breakRule,
    breakAfterMinutes: int(p?.breakAfterMinutes, d.breakAfterMinutes, 0,
      1440),
  };
}

/** Problems a person should fix before saving (codes, not words). */
export function dayrulesProblems(p: DayrulesPolicy): string[] {
  const out: string[] = [];
  if (p.halfMinMinutes > p.halfDayMinutes) out.push("half-order");
  if (p.halfDayMinutes >= p.standardMinutes) out.push("half-below-std");
  if (p.breakMinutes >= p.standardMinutes) out.push("break-too-long");
  return out;
}
