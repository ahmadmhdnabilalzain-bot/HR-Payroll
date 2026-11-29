import { fils, type Fils } from "@payroll/engine";
import { isOffice, type DeskCtx, type Viewer } from "../ctx";
import { SHARE_GRANTS, SHARE_PLANS, type SharePlan } from "../data";
import { lastEntry, type DeskSlice } from "../log";
import { IDEA } from "./id";

export { IDEA };

/** Holdings and values: HR and the General manager only. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

export interface Holder {
  employeeId: string;
  name: string;
  granted: number;
  vested: number;
  unvested: number;
  /** Vested units at the price the finance team entered. */
  value: Fils;
  /** The share of the pool entered by finance, by units granted. */
  poolShare: Fils | null;
  grantedOn: string;
  /** Units that vest on the next monthly date, and that date. */
  next: { on: string; units: number } | null;
}

export interface PlanView {
  plan: SharePlan;
  holders: Holder[];
  totalUnits: number;
  totalVested: number;
  totalValue: Fils;
  reviewedOn: string | null;
  askedTaskId: string | null;
}

/** Whole months from one date to another (day of month counted). */
export function monthsBetween(from: string, to: string): number {
  const [fy = 0, fm = 0, fd = 0] = from.split("-").map(Number);
  const [ty = 0, tm = 0, td = 0] = to.split("-").map(Number);
  const n = (ty - fy) * 12 + (tm - fm) - (td < fd ? 1 : 0);
  return Math.max(0, n);
}

/** Units vested after a number of months: nothing before the cliff,
 * then evenly each month to the end, whole units rounded down. */
export function vestedAfter(units: number, months: number,
  plan: Pick<SharePlan, "vestMonths" | "cliffMonths">): number {
  if (months < plan.cliffMonths) return 0;
  return Math.floor(units * Math.min(months, plan.vestMonths) /
    plan.vestMonths);
}

const addMonths = (iso: string, n: number): string => {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0))
    .getUTCDate();
  t.setUTCDate(Math.min(d, last));
  return t.toISOString().slice(0, 10);
};

/**
 * Each plan as of the demo's today. Vesting and the pool follow the
 * plan's own terms; the price is the one finance typed, with its date.
 * Only today is worked out: a coming date would read as a forecast, so
 * the page shows units that vest next and never a value for them.
 */
export function plansOf(c: DeskCtx, s: DeskSlice): PlanView[] {
  return SHARE_PLANS.map((plan): PlanView => {
    const grants = SHARE_GRANTS.filter((g) => g.planId === plan.id &&
      c.person(g.employeeId) !== undefined);
    const totalUnits = grants.reduce((n, g) => n + g.units, 0);
    const holders = grants.map((g): Holder => {
      const months = monthsBetween(g.grantedOn, c.asOf);
      const vested = vestedAfter(g.units, months, plan);
      const nextMonths = Math.max(months + 1, plan.cliffMonths);
      const next = vested >= g.units ? null : {
        on: addMonths(g.grantedOn, nextMonths),
        units: vestedAfter(g.units, nextMonths, plan) - vested };
      return { employeeId: g.employeeId, name: c.name(g.employeeId),
        granted: g.units, vested, unvested: g.units - vested,
        value: fils(BigInt(vested) * BigInt(plan.unitPrice)),
        poolShare: null, grantedOn: g.grantedOn, next };
    }).sort((a, b) => b.granted - a.granted ||
      a.employeeId.localeCompare(b.employeeId));
    if (plan.pool !== null && totalUnits > 0 && holders.length > 0) {
      const pool = BigInt(plan.pool.amount);
      let given = 0n;
      for (const h of holders) {
        const part = pool * BigInt(h.granted) / BigInt(totalUnits);
        h.poolShare = fils(part);
        given += part;
      }
      // The odd fils left by rounding go to the largest holder, so the
      // shares always add up to the pool.
      holders[0]!.poolShare = fils(BigInt(holders[0]!.poolShare!) +
        (pool - given));
    }
    const review = lastEntry(s, IDEA, "share-review", plan.id);
    const ask = lastEntry(s, IDEA, "share-ask", plan.id);
    return { plan, holders, totalUnits,
      totalVested: holders.reduce((n, h) => n + h.vested, 0),
      totalValue: fils(holders.reduce((n, h) => n + BigInt(h.value), 0n)),
      reviewedOn: review?.on ?? null,
      askedTaskId: ask === null ? null : String(ask.data["taskId"]) };
  });
}

export const planOf = (list: readonly PlanView[], id: string)
  : PlanView | undefined => list.find((x) => x.plan.id === id);
