import { addDays, daysBetween } from "../dates";
import { fils, mulDiv, type Fils } from "../money";
import {
  changeDates, isMonthlyElement, monthlyAmountsOn,
} from "./amounts";
import type {
  AssignmentRow, ElementDef, ElementLine, MonthFacts, ProrataResult,
} from "./types";

/**
 * Monthly elements for joiners, leavers, unpaid leave and pay that
 * changed inside the month. Elements that prorate the same way are
 * worked out together as one group with the rule the payroll has
 * always used (days are calendar days, see the payformula pack):
 *   month's pay = the group's amounts in force on the last day employed;
 *   days not employed = round(pay x days not employed / days in month);
 *   unpaid leave = round(pay x unpaid days / days in month);
 *   pay change = round(sum of (part pay - pay) x part days / days).
 * Each figure is rounded once, half up. The group's result is shared
 * out to its elements, the rounding going to the largest one.
 */
const zero = fils(0n);
const sum = (xs: readonly bigint[]): Fils =>
  fils(xs.reduce((t, x) => t + x, 0n));

/** Weekly or twice-monthly pay: a full-month-only element is paid once,
 * in the month's last period, to a person employed the whole month. */
function fullMonthPaid(facts: MonthFacts): boolean {
  const p = facts.period;
  if (p === undefined) return facts.daysEmployed >= facts.daysInMonth;
  return p.periodNo === p.periods &&
    p.monthDaysEmployed >= facts.daysInMonth;
}

export interface Segment {
  from: string;
  to: string;
  days: number;
  amounts: Map<string, Fils>;
}

/** The employed part of the month cut at every change of a monthly
 * element, with the amounts in force in each part. */
export function monthSegments(defs: readonly ElementDef[],
  rows: readonly AssignmentRow[], facts: MonthFacts,
  variables: Map<string, bigint>, maxLength: number): Segment[] {
  const monthly = new Set(defs.filter(isMonthlyElement).map((d) => d.id));
  const cuts = changeDates(rows, monthly, facts.from, facts.to);
  const segments: Segment[] = [];
  let cursor = facts.from;
  for (const cut of [...cuts, addDays(facts.to, 1)]) {
    const last = addDays(cut, -1);
    segments.push({ from: cursor, to: last,
      days: daysBetween(cursor, last) + 1,
      amounts: monthlyAmountsOn(defs, rows, cursor, variables, maxLength) });
    cursor = cut;
  }
  return segments;
}

interface Figures { prorata: Fils; earned: Fils }

const lastOf = (segments: readonly Segment[]): Segment =>
  segments[segments.length - 1]!;
const amountIn = (s: Segment, code: string): Fils =>
  s.amounts.get(code) ?? zero;

/** The group's month: the payroll's long-standing rounding, applied to
 * the group's total. */
function groupFigures(members: readonly ElementDef[],
  segments: readonly Segment[], facts: MonthFacts): Figures {
  const first = members[0]!;
  const totalOf = (s: Segment): Fils =>
    sum(members.map((d) => amountIn(s, d.code)));
  const pay = totalOf(lastOf(segments));
  const days = BigInt(facts.daysInMonth);
  let notEmployed = zero;
  if (first.proration === "CALENDAR_DAYS") {
    notEmployed = mulDiv(pay, days - BigInt(facts.daysEmployed), days,
      "HALF_UP");
  }
  if (first.proration === "FULL_MONTH_ONLY" && !fullMonthPaid(facts)) {
    notEmployed = pay;
  }
  const unpaid = first.unpaidLeaveReduces && notEmployed < pay
    ? mulDiv(pay, BigInt(facts.unpaidLeaveDays), days, "HALF_UP") : zero;
  const change = first.proration === "CALENDAR_DAYS"
    ? mulDiv(sum(segments.map((s) => (totalOf(s) - pay) * BigInt(s.days))),
      1n, days, "HALF_UP") : zero;
  const earned = pay - notEmployed - unpaid + change;
  return { prorata: change, earned: earned < 0n ? zero : fils(earned) };
}

/** One element's share of its group's result, rounded once. */
function shareOf(def: ElementDef, segments: readonly Segment[],
  facts: MonthFacts): Fils {
  const days = BigInt(facts.daysInMonth);
  const base = amountIn(lastOf(segments), def.code);
  const unpaid = def.unpaidLeaveReduces ? BigInt(facts.unpaidLeaveDays) : 0n;
  if (def.proration === "CALENDAR_DAYS") {
    const earned = segments.reduce(
      (t, s) => t + amountIn(s, def.code) * BigInt(s.days), 0n);
    return mulDiv(fils(earned - base * unpaid), 1n, days, "HALF_UP");
  }
  if (def.proration === "FULL_MONTH_ONLY" && !fullMonthPaid(facts)) {
    return zero;
  }
  return mulDiv(base, days - unpaid, days, "HALF_UP");
}

/** Lines of one proration group, with the group's rounding put on its
 * largest element. */
export function prorateGroup(members: readonly ElementDef[],
  segments: readonly Segment[], facts: MonthFacts):
  { lines: ElementLine[]; prorata: ProrataResult | null } {
  const figures = groupFigures(members, segments, facts);
  const last = lastOf(segments);
  const lines: ElementLine[] = members.map((def) => {
    const share = shareOf(def, segments, facts);
    return { element: def, amount: share < 0n ? zero : share,
      monthlyAmount: amountIn(last, def.code), quantityX100: null,
      rate: null };
  });
  const remainder = figures.earned - sum(lines.map((l) => l.amount));
  if (remainder !== 0n) {
    const largest = [...lines].sort((a, b) => {
      const byPay = (b.monthlyAmount ?? zero) - (a.monthlyAmount ?? zero);
      return byPay !== 0n ? (byPay > 0n ? 1 : -1)
        : a.element.sortOrder - b.element.sortOrder;
    })[0]!;
    largest.amount = fils(largest.amount + remainder);
  }
  const prorata = figures.prorata === 0n ? null : {
    amount: figures.prorata,
    segments: segments.map((s) => ({ from: s.from, to: s.to,
      monthly: sum(members.map((d) => amountIn(s, d.code))) })),
  };
  return { lines, prorata };
}

/** Monthly elements grouped by how they prorate (earnings and
 * deductions apart; employer costs on their own). */
export function prorationGroups(defs: readonly ElementDef[]):
  ElementDef[][] {
  const groups = new Map<string, ElementDef[]>();
  for (const d of defs) {
    const key = [d.kind, d.proration, d.unpaidLeaveReduces,
      d.employerCost].join("|");
    groups.set(key, [...(groups.get(key) ?? []), d]);
  }
  return [...groups.values()];
}
