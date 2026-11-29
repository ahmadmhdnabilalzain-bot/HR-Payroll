import { fils, type Fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import { keepBase } from "../demo/sign-in";
import type { DemoState } from "../demo/state";

/**
 * A salary hold (24ap): the person's October net leaves the salary
 * file and joins "held out". It is NOT a missing account number, so it
 * never feeds `heldIds()` (that list stops the run being signed off);
 * it has its own set. Pure fils arithmetic on nets the engine already
 * computed; the pay run's file, records and explanations are rebuilt
 * from the same engine in payfx/engine.ts.
 */
export type HoldSource = Pick<DemoState, "salaryHolds">;

/** How a held payslip says why (also tells a hold from no IBAN). */
export const HOLD_WORDS = "Salary on hold";

/** Held people who are in the file now (a person with no account
 * is already held out, so a hold on them moves nothing). */
export function heldOutIds(d: DemoData, s: HoldSource): string[] {
  return s.salaryHolds.filter((h) => {
    const slip = d.people.payslip(h.employeeId);
    return slip !== null && (slip.held === null ||
      slip.held.startsWith(HOLD_WORDS));
  }).map((h) => h.employeeId);
}

/** Net pay moved out of the file by the holds. */
export function heldMoved(d: DemoData, ids: readonly string[]): Fils {
  return fils(ids.reduce((n, id) =>
    n + (d.people.payslip(id)?.netFils ?? 0n), 0n));
}

const cache = new WeakMap<DemoData, Map<string, DemoData>>();

/** The data with the holds laid over it; the same object when none. */
export function withHolds(d: DemoData, s: HoldSource): DemoData {
  const ids = heldOutIds(d, s);
  if (ids.length === 0) return d;
  const key = ids.join("|") + s.salaryHolds.map((h) => h.reason).join("|");
  const byKey = cache.get(d) ?? new Map<string, DemoData>();
  cache.set(d, byKey);
  const hit = byKey.get(key);
  if (hit !== undefined) return hit;
  const moved = heldMoved(d, ids);
  const reason = new Map(s.salaryHolds.map((h) => [h.employeeId, h.reason]));
  const view: DemoData = { ...d,
    headline: () => {
      const h = d.headline();
      return { ...h, sifTotalFils: fils(h.sifTotalFils - moved),
        heldNetFils: fils(h.heldNetFils + moved),
        sifPeople: h.sifPeople - ids.length };
    },
    people: { ...d.people, payslip: (id) => {
      const slip = d.people.payslip(id);
      const why = reason.get(id);
      return slip === null || why === undefined || !ids.includes(id)
        ? slip : { ...slip, held: `${HOLD_WORDS}: ${why}.` };
    } } };
  keepBase(view, d);
  byKey.set(key, view);
  return view;
}
