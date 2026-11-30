import { addDays, daysBetween, toDay } from "@/lib/dates";
import { date as formatDate } from "@/lib/format";
import { D, round2, sum, type Decimal } from "@/server/money";
import { changeDates, isMonthlyElement, monthlyAmountsOn } from "./amounts";
import type { AssignmentRow, ElementDef, ElementLine, MonthFacts, ProrataResult } from "./types";

/**
 * Monthly elements for joiners, leavers, unpaid leave and pay that changed inside the month.
 * Elements that prorate the same way are worked out together as one group with the rule the
 * payroll has always used, so a converted company's pay is unchanged to the fils:
 *   month's pay = the group's amounts in force on the last day employed;
 *   days not employed = round(month's pay / days in month x days not employed);
 *   unpaid leave = round(month's pay / days in month x unpaid days);
 *   pay change = round(sum over the parts of the month of (that part's pay - month's pay) / days x part's days).
 * The group's result is then shared out to its elements, the rounding going to the largest one.
 */

/**
 * True when a full-month-only element is paid in this run: the person was employed the whole month, and
 * for weekly or twice-monthly pay the run is the month's last period (the element is paid once, there).
 */
function fullMonthPaid(facts: MonthFacts): boolean {
  if (!facts.period) return facts.daysEmployed >= facts.daysInMonth;
  return facts.period.periodNo === facts.period.periods && facts.period.monthDaysEmployed >= facts.daysInMonth;
}

export type Segment = { from: Date; to: Date; days: number; amounts: Map<string, Decimal> };

/** The employed part of the month cut at every change of a monthly element, with the amounts in force. */
export function monthSegments(
  defs: ElementDef[],
  rows: AssignmentRow[],
  facts: MonthFacts,
  variables: Map<string, Decimal>,
): Segment[] {
  const monthly = new Set(defs.filter(isMonthlyElement).map((def) => def.id));
  const cuts = changeDates(rows, monthly, facts.from, facts.to);
  const segments: Segment[] = [];
  let cursor = toDay(facts.from);
  for (const cut of [...cuts, addDays(toDay(facts.to), 1)]) {
    const last = addDays(cut, -1);
    const amounts = monthlyAmountsOn(defs, rows, cursor, variables);
    segments.push({ from: cursor, to: last, days: daysBetween(cursor, last) + 1, amounts });
    cursor = cut;
  }
  return segments;
}

type GroupFigures = { monthlyPay: Decimal; notEmployed: Decimal; unpaid: Decimal; prorata: Decimal; earned: Decimal };

/** The group's month: the payroll's long-standing rounding, applied to the group's total. */
function groupFigures(members: ElementDef[], segments: Segment[], facts: MonthFacts): GroupFigures {
  const { proration, unpaidLeaveReduces } = members[0];
  const totalOf = (segment: Segment) => sum(members.map((def) => segment.amounts.get(def.code) ?? 0));
  const monthlyPay = totalOf(segments[segments.length - 1]);
  const days = facts.daysInMonth;
  const dayRate = monthlyPay.dividedBy(days);
  let notEmployed = D(0);
  if (proration === "CALENDAR_DAYS") notEmployed = round2(dayRate.times(days - facts.daysEmployed));
  if (proration === "FULL_MONTH_ONLY" && !fullMonthPaid(facts)) notEmployed = monthlyPay;
  const unpaid =
    unpaidLeaveReduces && notEmployed.lessThan(monthlyPay) ? round2(dayRate.times(facts.unpaidLeaveDays)) : D(0);
  const prorata =
    proration === "CALENDAR_DAYS"
      ? round2(sum(segments.map((s) => totalOf(s).minus(monthlyPay).dividedBy(days).times(s.days))))
      : D(0);
  const earned = monthlyPay.minus(notEmployed).minus(unpaid).plus(prorata);
  return { monthlyPay, notEmployed, unpaid, prorata, earned: earned.isNegative() ? D(0) : earned };
}

/** One element's unrounded share of its group's result. */
function exactShare(def: ElementDef, segments: Segment[], facts: MonthFacts): Decimal {
  const days = facts.daysInMonth;
  const base = segments[segments.length - 1].amounts.get(def.code) ?? D(0);
  const unpaid = def.unpaidLeaveReduces ? base.dividedBy(days).times(facts.unpaidLeaveDays) : D(0);
  if (def.proration === "CALENDAR_DAYS") {
    const earned = sum(segments.map((s) => (s.amounts.get(def.code) ?? D(0)).dividedBy(days).times(s.days)));
    return earned.minus(unpaid);
  }
  if (def.proration === "FULL_MONTH_ONLY" && !fullMonthPaid(facts)) return D(0);
  return base.minus(unpaid);
}

/** "01 Oct 2026 to 14 Oct 2026: 31150.00 a month; 15 Oct 2026 to 31 Oct 2026: 32400.00 a month". */
function prorataLabel(members: ElementDef[], segments: Segment[]): string {
  return segments
    .map((s) => {
      const total = sum(members.map((def) => s.amounts.get(def.code) ?? 0));
      return `${formatDate(s.from)} to ${formatDate(s.to)}: ${total.toFixed(2)} a month`;
    })
    .join("; ");
}

/** Lines of one proration group, with the rounding of the group put on its largest element. */
export function prorateGroup(
  members: ElementDef[],
  segments: Segment[],
  facts: MonthFacts,
): { lines: ElementLine[]; prorata: ProrataResult | null } {
  const figures = groupFigures(members, segments, facts);
  const last = segments[segments.length - 1];
  const lines = members.map((def) => {
    const share = round2(exactShare(def, segments, facts));
    const monthlyAmount = last.amounts.get(def.code) ?? D(0);
    return { element: def, amount: share.isNegative() ? D(0) : share, monthlyAmount, quantity: null, rate: null };
  });
  const remainder = figures.earned.minus(sum(lines.map((line) => line.amount)));
  if (!remainder.isZero()) {
    const largest = [...lines].sort(
      (a, b) => b.monthlyAmount.comparedTo(a.monthlyAmount) || a.element.sortOrder - b.element.sortOrder,
    )[0];
    largest.amount = largest.amount.plus(remainder);
  }
  const prorata = figures.prorata.isZero() ? null : { amount: figures.prorata, label: prorataLabel(members, segments) };
  return { lines, prorata };
}

/** Monthly elements grouped by how they prorate (earnings and deductions apart). */
export function prorationGroups(defs: ElementDef[]): ElementDef[][] {
  const groups = new Map<string, ElementDef[]>();
  for (const def of defs) {
    // Employer costs prorate on their own, so their rounding never lands on an employee's earning.
    const key = `${def.kind}|${def.proration}|${def.unpaidLeaveReduces}|${def.employerCost}`;
    groups.set(key, [...(groups.get(key) ?? []), def]);
  }
  return [...groups.values()];
}
