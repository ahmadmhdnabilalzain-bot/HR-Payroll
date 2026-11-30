import { D, round2, type Decimal } from "@/server/money";
import { isQuantityElement } from "./amounts";
import { computeMonth } from "./calc";
import type { AssignmentRow, ElementDef, ElementLine, MonthFacts } from "./types";

/**
 * Retro pay (as Oracle's retro): every month already paid is worked out again with the element
 * history as it stands today; where an element comes to more or less than was paid for that month
 * (counting retro paid since), the difference is paid now as a line labelled with the month.
 * Attendance is not re-read: days and hours keep the quantities paid then, so a change to attendance
 * goes through the attendance correction process and is never paid twice. Pure.
 */

/** A month already paid for one employee: what each element paid for it, regular and retro. */
export type PaidMonth = {
  facts: MonthFacts;
  /** Paid for the month by element id: the regular line plus retro lines paid since. */
  paid: Map<string, Decimal>;
  /** Quantity paid for days-or-hours elements, by element id. */
  quantities: Map<string, Decimal>;
  /** Paid in a daily- or hourly-rated group: the standard monthly pay fields were not paid. */
  ratedOnly?: boolean;
};

/** A daily- or hourly-rated worker is paid by the rated elements, not the monthly pay fields on the record. */
export function withoutStandardRows(defs: ElementDef[], rows: AssignmentRow[]): AssignmentRow[] {
  const standard = new Set(defs.filter((def) => def.standardField).map((def) => def.id));
  return rows.filter((row) => !standard.has(row.elementId));
}

/** A days-or-hours element priced again: at today's rates, on the quantity paid then. */
function onPaidQuantity(line: ElementLine, paidQuantity: Decimal | undefined): Decimal {
  if (!paidQuantity || !line.quantity || line.quantity.equals(paidQuantity)) return line.amount;
  if (line.quantity.isZero()) return round2((line.rate ?? D(0)).times(paidQuantity));
  return round2(line.amount.times(paidQuantity).dividedBy(line.quantity));
}

/** What each element should have paid for the month, by element id. */
function entitledFor(month: PaidMonth, defs: ElementDef[], rows: AssignmentRow[]): Map<string, Decimal> {
  const own = month.ratedOnly ? withoutStandardRows(defs, rows) : rows;
  const result = computeMonth({
    defs: defs.filter((def) => def.recurrence === "RECURRING"),
    rows: own,
    oneOffs: [],
    facts: month.facts,
  });
  const entitled = new Map<string, Decimal>();
  for (const line of [...result.earnings, ...result.deductions]) {
    const amount = isQuantityElement(line.element)
      ? onPaidQuantity(line, month.quantities.get(line.element.id))
      : line.amount;
    entitled.set(line.element.id, amount);
  }
  return entitled;
}

/** The retro lines for one employee across the months already paid. */
export function retroLines(defs: ElementDef[], rows: AssignmentRow[], months: PaidMonth[]): ElementLine[] {
  const eligible = defs.filter((def) => def.retroEligible && def.recurrence === "RECURRING");
  const lines: ElementLine[] = [];
  for (const month of months) {
    const entitled = entitledFor(month, defs, rows);
    for (const def of eligible) {
      const difference = (entitled.get(def.id) ?? D(0)).minus(month.paid.get(def.id) ?? D(0));
      if (difference.isZero()) continue;
      lines.push({
        element: def,
        amount: difference,
        monthlyAmount: null,
        quantity: null,
        rate: null,
        forYear: month.facts.year,
        forMonth: month.facts.month,
      });
    }
  }
  return lines;
}
