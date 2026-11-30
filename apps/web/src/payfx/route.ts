import { runPhase } from "../demo/derive";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { goesIntoOf, type GoesInto } from "../hrflags/cutoff";
import { payPolicyOf } from "../hrflags/state";
import type { FxItem } from "./effects";

/**
 * The cut-off day reaches the pay effects (24bk, ruling 24bj point 1).
 * Pure. Each decided entry is put in the run month's payroll or the
 * next one by the same rule the confirmation sentence uses
 * (`hrflags/cutoff.ts`, `goesIntoOf`), read on the day it was made:
 *
 * - the run month's payroll is closed: next month, always;
 * - a cut-off day is set and the entry was made on or before it: the
 *   run month (it is worked out again before it closes);
 * - otherwise (no cut-off day, the default, or made after it): next.
 *
 * An entry made in a month before the run month counts as made on day
 * 1; one made after the run month always goes to the next run. An
 * entry with no day (a leave advance) follows its own schedule: next.
 * With no cut-off day nothing moves, so the default story is unchanged.
 */
export interface FxRouteCtx {
  /** "2026-10". */
  runMonth: string;
  closed: boolean;
  cutoffDay: number | null;
}

export interface FxRouted {
  item: FxItem;
  goes: GoesInto | null;
}

export interface FxSplit {
  thisRun: FxItem[];
  nextRun: FxItem[];
  routed: FxRouted[];
}

export function routeOne(i: FxItem, c: FxRouteCtx): GoesInto | null {
  const on = i.madeOn ?? null;
  if (on === null) return null;
  const ym = on.slice(0, 7);
  if (ym > c.runMonth) {
    return { ...goesIntoOf(c.runMonth, true, 1, c.cutoffDay),
      why: "calculated" };
  }
  const day = ym < c.runMonth ? 1 : Number(on.slice(8, 10));
  return goesIntoOf(c.runMonth, c.closed, day, c.cutoffDay);
}

export function routeFx(items: readonly FxItem[], c: FxRouteCtx)
  : FxSplit {
  const routed = items.map((item) => ({ item, goes: routeOne(item, c) }));
  return { routed,
    thisRun: routed.filter((r) => r.goes?.into === "this")
      .map((r) => r.item),
    nextRun: routed.filter((r) => r.goes?.into !== "this")
      .map((r) => r.item) };
}

/** The demo's run month, whether it is closed, and the cut-off day. */
export function routeCtxOf(d: DemoData, s: DemoState): FxRouteCtx {
  const rm = d.headline().runMonth;
  return { runMonth: rm.length === 7 ? rm : d.people.asOf.slice(0, 7),
    closed: runPhase(d, s) === "file",
    cutoffDay: payPolicyOf(s).cutoffDay };
}
