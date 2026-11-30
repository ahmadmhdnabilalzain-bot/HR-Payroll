import { fils, mulDiv, type Fils } from "../money";
import { isQuantityElement } from "./amounts";
import { computeMonth } from "./calc";
import type {
  AssignmentRow, ElementDef, ElementLine, MonthFacts,
} from "./types";

/**
 * Retro pay: every month already paid is worked out again with the
 * element history as it stands today; where an element comes to more
 * or less than was paid for that month (counting retro paid since),
 * the difference is paid now as a line carrying the month it is for.
 * Attendance is not re-read: days and hours keep the quantities paid
 * then, so a change to attendance goes through the attendance
 * correction process and is never paid twice. Pure.
 */
export interface PaidMonth {
  facts: MonthFacts;
  /** Paid for the month by element id: regular plus retro since. */
  paid: Map<string, Fils>;
  /** Quantity (hundredths) paid for days-or-hours elements. */
  quantities: Map<string, bigint>;
  /** Paid in a daily- or hourly-rated group: the standard monthly pay
   * fields were not paid. */
  ratedOnly?: boolean;
}

const zero = fils(0n);

/** A rated worker is paid by the rated elements, not the standard
 * monthly pay fields on the record. */
export function withoutStandardRows(defs: readonly ElementDef[],
  rows: readonly AssignmentRow[]): AssignmentRow[] {
  const standard = new Set(
    defs.filter((d) => d.standardField !== null).map((d) => d.id));
  return rows.filter((r) => !standard.has(r.elementId));
}

/** A days-or-hours element priced again: today's rates, the quantity
 * paid then. */
function onPaidQuantity(line: ElementLine, paid: bigint | undefined): Fils {
  const q = line.quantityX100;
  if (paid === undefined || q === null || q === paid) return line.amount;
  if (q === 0n) return mulDiv(line.rate ?? zero, paid, 100n, "HALF_UP");
  return mulDiv(line.amount, paid, q, "HALF_UP");
}

/** What each element should have paid for the month, by element id. */
function entitledFor(month: PaidMonth, defs: readonly ElementDef[],
  rows: readonly AssignmentRow[], maxLength: number): Map<string, Fils> {
  const own = month.ratedOnly === true ? withoutStandardRows(defs, rows)
    : [...rows];
  const result = computeMonth({
    defs: defs.filter((d) => d.recurrence === "RECURRING"), rows: own,
    oneOffs: [], facts: month.facts, maxLength });
  const entitled = new Map<string, Fils>();
  for (const line of [...result.earnings, ...result.deductions]) {
    entitled.set(line.element.id, isQuantityElement(line.element)
      ? onPaidQuantity(line, month.quantities.get(line.element.id))
      : line.amount);
  }
  return entitled;
}

/** The retro lines for one employee across the months already paid. */
export function retroLines(defs: readonly ElementDef[],
  rows: readonly AssignmentRow[], months: readonly PaidMonth[],
  maxLength: number): ElementLine[] {
  const eligible = defs.filter(
    (d) => d.retroEligible && d.recurrence === "RECURRING");
  const lines: ElementLine[] = [];
  for (const month of months) {
    const entitled = entitledFor(month, defs, rows, maxLength);
    for (const def of eligible) {
      const diff = (entitled.get(def.id) ?? zero) -
        (month.paid.get(def.id) ?? zero);
      if (diff === 0n) continue;
      lines.push({ element: def, amount: fils(diff), monthlyAmount: null,
        quantityX100: null, rate: null, forYear: month.facts.year,
        forMonth: month.facts.month });
    }
  }
  return lines;
}
