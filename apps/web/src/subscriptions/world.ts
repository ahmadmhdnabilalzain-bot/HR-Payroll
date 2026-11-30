import {
  annualised,
  billPeriod,
  churnBp,
  CYCLE_MONTHS,
  daysBetween,
  monthlyOf,
  periodStart,
  spreadRevenue,
} from "@payroll/engine";
import type { Bill, Contract, Plan, SubsState } from "./model";
import { TEMPLATE_PLANS, templateOf } from "./templates";

/** Every plan: the templates' and the custom ones. */
export const plansOf = (s: SubsState): Plan[] =>
  [...TEMPLATE_PLANS, ...s.plans];

export const planOf = (s: SubsState, id: string): Plan | undefined =>
  plansOf(s).find((p) => p.id === id);

export const contractOf = (s: SubsState, id: string): Contract | undefined =>
  s.contracts.find((c) => c.id === id);

export const billsOf = (s: SubsState, contractId: string): Bill[] =>
  s.bills.filter((b) => b.contractId === contractId);

/** The next period to bill for a contract, or null (term over). */
export function nextPeriod(c: Contract) {
  return billPeriod(c.anchor, c.cycle, c.price, c.k, c.endDate);
}

/** Is a cycle due to be billed on `asOf`? Never while paused or ended. */
export const dueOn = (c: Contract, asOf: string): boolean => {
  if (c.state !== "active") return false;
  const p = nextPeriod(c);
  return p !== null && daysBetween(p.from, asOf) >= 0;
};

export type Shown = "active" | "paused" | "cancelled" | "ended";

/** The state a person reads: a finished term is "ended". */
export function shownState(c: Contract, asOf: string): Shown {
  if (c.state !== "active") return c.state;
  return nextPeriod(c) === null && daysBetween(c.endDate, asOf) >= 0
    ? "ended" : "active";
}

/** The days a term has left; negative once it is over. */
export const daysLeft = (c: Contract, asOf: string): number =>
  daysBetween(asOf, c.endDate);

/** The remind-before days for a contract's template (30 by default). */
export const remindDays = (c: Contract): number =>
  templateOf(c.templateId)?.remindDays ?? 30;

/** Does the renewal reminder window cover `asOf`? (one month by default) */
export function reminderOpen(c: Contract, asOf: string, days: number)
  : boolean {
  if (c.state === "cancelled") return false;
  const left = daysLeft(c, asOf);
  return left >= 0 && left <= days;
}

export interface Insight {
  /** Contracts counted (active, not paused). */
  live: number;
  mrr: number;
  arr: number;
  paused: number;
  lostInYear: number;
  atStart: number;
  churn: number | null;
  /** Each live contract's annual figure, for the explain drawer. */
  lines: { id: string; ref: string; name: string; annual: number;
    monthly: number }[];
}

/** MRR, ARR and churn as at a day, from the contracts alone. */
export function insight(s: SubsState, asOf: string): Insight {
  const live = s.contracts.filter((c) => c.state === "active" &&
    shownState(c, asOf) === "active");
  const lines = live.map((c) => ({ id: c.id, ref: c.ref,
    name: c.party.name, annual: annualised(c.price, c.cycle),
    monthly: monthlyOf(c.price, c.cycle) }));
  const from = yearBefore(asOf);
  const began = s.contracts.filter((c) => daysBetween(c.start, from) > 0 &&
    (c.cancel === null || daysBetween(from, c.cancel.date) > 0));
  const lost = began.filter((c) => c.cancel !== null &&
    daysBetween(c.cancel.date, asOf) >= 0);
  return { live: live.length, mrr: lines.reduce((a, l) => a + l.monthly, 0),
    arr: lines.reduce((a, l) => a + l.annual, 0),
    paused: s.contracts.filter((c) => c.state === "paused").length,
    lostInYear: lost.length, atStart: began.length,
    churn: churnBp(lost.length, began.length), lines };
}

/** The same day a year earlier (29 Feb clamps to 28 Feb). */
export function yearBefore(day: string): string {
  const y = Number(day.slice(0, 4)) - 1;
  const rest = day.slice(4);
  return rest === "-02-29" ? `${y}-02-28` : `${y}${rest}`;
}

/** Every month the bill's revenue is spread over (for the schedule). */
export const partsOf = (b: Bill) => spreadRevenue(b.net, b.from, b.to);

export { CYCLE_MONTHS, periodStart };
