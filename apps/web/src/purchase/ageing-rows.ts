import { daysBetween, isValidIsoDate } from "@payroll/engine";
import { mayView as payablesMayView, type Seat } from
  "../payables/access";
import { billTotal } from "../payables/bills";
import type { Bill, World } from "../payables/model";
import type { RepCtx } from "./report-ctx";

/**
 * Supplier ageing: what the company owes each supplier on the demo's
 * day, by how many days past the due date each bill is. Read from
 * Payables' world: bills that are booked and not paid, at their gross
 * (net plus VAT). Draft and waiting bills are not owed yet (a count
 * only); paid and declined bills are left out. Dates are ISO strings
 * and days come from the engine; the machine's clock is never read.
 */
/** May this seat see supplier ageing? It is Payables' data, so only a
 * seat Payables itself lets in (payables/access.ts `mayView`): Purchase
 * opens to the manager seat, Payables does not, so a manager sees no
 * ageing heading, figure, link or PDF section at all. */
export const seesAgeing = (seat: Seat): boolean => payablesMayView(seat);

export const AGE_BUCKETS = ["notDue", "d30", "d60", "d90", "over90",
  "noDue"] as const;
export type AgeBucket = (typeof AGE_BUCKETS)[number];

/** The column a number of days past due falls in (due today: 0). */
export function ageBucket(daysLate: number): Exclude<AgeBucket, "noDue"> {
  if (daysLate <= 0) return "notDue";
  if (daysLate <= 30) return "d30";
  if (daysLate <= 60) return "d60";
  if (daysLate <= 90) return "d90";
  return "over90";
}

export interface AgeBill {
  bill: Bill;
  /** Gross owed, in fils. */
  owed: number;
  /** Days past the due date on the demo's day; null: no due date. */
  daysLate: number | null;
  bucket: AgeBucket;
}

export interface AgeRow {
  /** The supplier's id, or "" for the totals row. */
  supplierId: string;
  name: string;
  by: Record<AgeBucket, number>;
  total: number;
  /** Most days past due of any bill here; null when none is overdue. */
  oldest: number | null;
  bills: AgeBill[];
}

export interface Ageing {
  rows: AgeRow[];
  totals: AgeRow;
  /** Draft or waiting bills: not yet owed, a count only. */
  waiting: Bill[];
}

export type AgeSort = "total" | "oldest";

const zero = (): Record<AgeBucket, number> => ({ notDue: 0, d30: 0,
  d60: 0, d90: 0, over90: 0, noDue: 0 });

/** One bill aged on a day: null unless it is booked and not paid. */
export function ageBill(b: Bill, today: string): AgeBill | null {
  if (b.state !== "booked") return null;
  const owed = billTotal(b);
  if (!isValidIsoDate(b.dueDate)) {
    return { bill: b, owed, daysLate: null, bucket: "noDue" };
  }
  const daysLate = daysBetween(b.dueDate, today);
  return { bill: b, owed, daysLate, bucket: ageBucket(daysLate) };
}

const byDue = (a: AgeBill, b: AgeBill): number =>
  (a.bill.dueDate || "9999").localeCompare(b.bill.dueDate || "9999") ||
  a.bill.number.localeCompare(b.bill.number) ||
  a.bill.id.localeCompare(b.bill.id);

/** A row from its bills (a supplier's, or every bill for the total). */
export function rowOf(supplierId: string, name: string,
  bills: readonly AgeBill[]): AgeRow {
  const by = zero();
  let oldest: number | null = null;
  for (const x of bills) {
    by[x.bucket] += x.owed;
    if (x.daysLate !== null && x.daysLate > 0 &&
      (oldest === null || x.daysLate > oldest)) oldest = x.daysLate;
  }
  return { supplierId, name, by, oldest, bills: [...bills].sort(byDue),
    total: bills.reduce((a, x) => a + x.owed, 0) };
}

/** Every booked, unpaid bill of the world, aged on `today`. */
export const ageBills = (w: World, today: string): AgeBill[] =>
  w.bills.flatMap((b) => {
    const x = ageBill(b, today);
    return x === null ? [] : [x];
  });

const byName = (a: AgeRow, b: AgeRow): number =>
  a.name.localeCompare(b.name) || a.supplierId.localeCompare(b.supplierId);

export function sortAge(rows: readonly AgeRow[], sort: AgeSort): AgeRow[] {
  return [...rows].sort((a, b) => sort === "oldest"
    ? (b.oldest ?? -1) - (a.oldest ?? -1) || b.total - a.total ||
      byName(a, b)
    : b.total - a.total || byName(a, b));
}

/** The whole section, or null when Payables is off. */
export function ageingOf(c: RepCtx, sort: AgeSort = "total")
  : Ageing | null {
  if (c.pay === null) return null;
  const all = ageBills(c.pay, c.today);
  const ids = [...new Set(all.map((x) => x.bill.supplierId))];
  const rows = ids.map((id) => rowOf(id, c.supplier(id) || id,
    all.filter((x) => x.bill.supplierId === id)));
  return { rows: sortAge(rows, sort),
    totals: rowOf("", c.say("age.total"), all),
    waiting: c.pay.bills.filter((b) => b.state === "draft" ||
      b.state === "waiting") };
}
