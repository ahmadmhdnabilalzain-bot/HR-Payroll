import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import type { Seat } from "./chain";

/**
 * Small helpers the sign-off chains share: who is signed in, which
 * seat they sit in, a stamp on the demo's own clock, and the input
 * guards. They live here (not in payrun) so hiring, payables and the
 * ledger read them with or without the pay run.
 */

/** Who the signed-in person is: the persona, or the seat holder. */
export const meOf = (d: DemoData, s: Pick<DemoState, "role" | "meId">)
  : string => s.meId ?? personFor(d, s.role);

/** The seat a signed-in person sits in for the chain, or null. */
export function seatOfSession(s: { role: string; readOnly: boolean;
  seatGrants: readonly string[] }): Seat | null {
  if (s.readOnly) return null;
  if (s.role === "hr") return "hr";
  if (s.role === "gm") return "gm";
  return s.seatGrants.includes("finance_officer") ? "finance" : null;
}

export const isFils = (n: unknown): n is number => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= 1_000_000_000_000;

/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;
export const clean = (t: string, max: number): string =>
  t.replace(CLEAN, " ").trim().slice(0, max);

/** Wall-clock ms from the page's own timer (the clock stays in main). */
export function nowMs(): number {
  return performance.timeOrigin + performance.now();
}

export const DEMO_CLOCK_LEAD_MS = 12 * 60_000;

/**
 * A moment of this visit on the demo's own clock: the demo's day
 * reaches the run DEMO_CLOCK_LEAD_MS after it was prepared, and time
 * runs on from the page opening.
 */
export function demoClockIso(atMs: number, preparedOn: string,
  preparedAt: string, origin = performance.timeOrigin): string {
  const start = Date.parse(`${preparedOn}T${preparedAt}:00+04:00`);
  return new Date(start + DEMO_CLOCK_LEAD_MS +
    Math.max(0, atMs - origin)).toISOString();
}

/** A moment on the demo's own clock (the run's day, from 09:42). */
export const stampNow = (d: DemoData): string =>
  demoClockIso(nowMs(), d.payCalendar().asOf, "09:30");
