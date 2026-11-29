import { runPhase } from "../demo/derive";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { payPolicyOf } from "./state";

/**
 * Which month's payroll an entry that affects pay goes into (24bk,
 * ruling 24bj point 1). The entry kinds are a claim, a correction, a
 * loan, a fine, a bonus and a reimbursement.
 *
 * - The month's payroll is closed (the payment file is issued): the
 *   entry goes into NEXT month's payroll, always.
 * - Otherwise, with a cut-off day set and the entry made on or before
 *   that day of the month: this month's payroll (it is worked out
 *   again before it closes).
 * - Otherwise (no cut-off day, which is the default "after the pay is
 *   calculated", or made after the cut-off day): next month's.
 *
 * The demo's October payroll is calculated and not closed, today is the
 * 27th: with no cut-off day every entry goes to November, which is also
 * where the pay-effects module (payfx) already puts it. The module is
 * NOT re-routed by a cut-off day: the sentence follows the setting, the
 * next-run lists do not (reported as a residual in LEDGER 24bk).
 */
export type Into = "this" | "next";
export type Why = "closed" | "after-cutoff" | "calculated" | "before-cutoff";

export interface GoesInto {
  into: Into;
  why: Why;
  /** "2026-10", the month the entry joins. */
  month: string;
  /** The run month and the next one, "2026-10" and "2026-11". */
  runMonth: string;
  nextMonth: string;
  cutoffDay: number | null;
}

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

export const monthName = (ym: string): string =>
  MONTHS[Number(ym.slice(5, 7)) - 1] ?? ym;

export function nextMonthOf(ym: string): string {
  const y = Number(ym.slice(0, 4));
  const m = Number(ym.slice(5, 7));
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

/** Pure form: `closed` and `day` (1 to 31, the day the entry is made). */
export function goesIntoOf(runMonth: string, closed: boolean, day: number,
  cutoffDay: number | null): GoesInto {
  const nextMonth = nextMonthOf(runMonth);
  const base = { runMonth, nextMonth, cutoffDay };
  if (closed) return { ...base, into: "next", why: "closed",
    month: nextMonth };
  if (cutoffDay !== null) {
    return day <= cutoffDay ? { ...base, into: "this",
      why: "before-cutoff", month: runMonth }
      : { ...base, into: "next", why: "after-cutoff", month: nextMonth };
  }
  return { ...base, into: "next", why: "calculated", month: nextMonth };
}

/** For an entry made on the demo's today (or `on`). */
export function goesInto(d: DemoData, s: DemoState, on?: string):
  GoesInto {
  const date = on ?? d.people.asOf;
  return goesIntoOf(d.headline().runMonth.length === 7
    ? d.headline().runMonth : d.people.asOf.slice(0, 7),
  runPhase(d, s) === "file", Number(date.slice(8, 10)),
  payPolicyOf(s).cutoffDay);
}
