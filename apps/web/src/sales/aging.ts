import { daysBetween, isValidIsoDate } from "@payroll/engine";
import { SALES } from "../taxreturns/sales-register";
import type { Fils, InvoiceView, World } from "./model";

/**
 * Aged receivables and customer statements, as at a date (the demo's
 * AS_OF). Only what is dated on or before that day counts: an invoice
 * issued later is not yet owed, a receipt dated later is not yet in.
 * Pure, so the figures are tested against the ledger's own 1310.
 */
export const BUCKETS = ["current", "d30", "d60", "d90", "over90"] as const;
export type Bucket = (typeof BUCKETS)[number];

export function bucketOf(daysPast: number): Bucket {
  if (daysPast <= 0) return "current";
  if (daysPast <= 30) return "d30";
  if (daysPast <= 60) return "d60";
  if (daysPast <= 90) return "d90";
  return "over90";
}

/** What was received against an invoice by a date. */
export function receivedBy(w: World, invoiceId: string, asOf: string)
  : Fils {
  return w.receipts.filter((r) => r.date <= asOf).reduce((a, r) => a +
    r.allocs.filter((x) => x.invoiceId === invoiceId)
      .reduce((n, x) => n + x.amount, 0), 0);
}

export interface AgedItem {
  invoice: InvoiceView;
  owed: Fils;
  daysPast: number;
  bucket: Bucket;
}

/** Each issued, unvoided invoice with something owed as at the date. */
export function agedItems(w: World, asOf: string): AgedItem[] {
  const out: AgedItem[] = [];
  for (const i of w.invoices) {
    if (i.state !== "issued" || i.date > asOf) continue;
    if (i.void !== null && i.void.date <= asOf) continue;
    const owed = i.total - receivedBy(w, i.id, asOf);
    if (owed <= 0) continue;
    const daysPast = isValidIsoDate(i.dueDate)
      ? daysBetween(i.dueDate, asOf) : 0;
    out.push({ invoice: i, owed, daysPast, bucket: bucketOf(daysPast) });
  }
  return out;
}

export interface AgedRow {
  customerId: string;
  by: Record<Bucket, Fils>;
  total: Fils;
  items: AgedItem[];
}

const zero = (): Record<Bucket, Fils> =>
  ({ current: 0, d30: 0, d60: 0, d90: 0, over90: 0 });

/** The register's own counterparty in the aged list (s3): the sales
 * register is fee income with no customer, so its rows are one line. */
export const REGISTER_CUSTOMER = "register";

/** Days from a register row's date to its due date (no terms are on the
 * register, so 30 days is assumed; a convention, said on the page). */
export const REGISTER_TERMS_DAYS = 30;

/** The register's rows dated on or before `asOf`, as one aged row: an
 * invoice owed in full from its own date, a credit note negative and
 * current. Its total is the ledger's register receivables (1310). */
export function registerAged(asOf: string): AgedRow | null {
  const rows = SALES.filter((x) => x.date <= asOf);
  if (rows.length === 0) return null;
  const by = zero();
  for (const x of rows) {
    const gross = x.net + x.vat;
    if (x.kind === "credit-note") by.current -= gross;
    else by[bucketOf(daysBetween(x.date, asOf) - REGISTER_TERMS_DAYS)] +=
      gross;
  }
  const total = BUCKETS.reduce((n, k) => n + by[k], 0);
  return { customerId: REGISTER_CUSTOMER, by, total, items: [] };
}

/** One row per customer with something owed, in the customers' order
 * (the sales module's invoices only). */
export function customerRows(w: World, asOf: string): AgedRow[] {
  const items = agedItems(w, asOf);
  return w.customers.flatMap((c) => {
    const mine = items.filter((x) => x.invoice.customerId === c.id);
    if (mine.length === 0) return [];
    const by = zero();
    for (const x of mine) by[x.bucket] += x.owed;
    return [{ customerId: c.id, by, total: mine.reduce((a, x) =>
      a + x.owed, 0), items: mine }];
  });
}

/** Every row of the aged list: the customers, then the sales register's
 * line (s3), so the total agrees with 1310 for what is posted. */
export function agedRows(w: World, asOf: string): AgedRow[] {
  const rows = customerRows(w, asOf);
  const reg = registerAged(asOf);
  return reg === null ? rows : [...rows, reg];
}

export function agedTotals(rows: readonly AgedRow[])
  : { by: Record<Bucket, Fils>; total: Fils } {
  const by = zero();
  for (const r of rows) for (const k of BUCKETS) by[k] += r.by[k];
  return { by, total: rows.reduce((a, r) => a + r.total, 0) };
}

export type StmtKind = "invoice" | "credit" | "receipt";

export interface StmtRow {
  date: string;
  kind: StmtKind;
  /** INV-0005, CN-0002 or RC-0003. */
  doc: string;
  /** The invoice or receipt the row opens. */
  id: string;
  charged: Fils;
  received: Fils;
  balance: Fils;
}

/** A customer's statement: invoices, credit notes and receipts, oldest
 * first, with the running balance, as at the date. */
export function statementOf(w: World, customerId: string, asOf: string)
  : StmtRow[] {
  const raw: Omit<StmtRow, "balance">[] = [];
  const mine = w.invoices.filter((i) => i.customerId === customerId &&
    i.state === "issued");
  for (const i of mine) {
    if (i.date <= asOf) raw.push({ date: i.date, kind: "invoice",
      doc: i.number, id: i.id, charged: i.total, received: 0 });
    if (i.void !== null && i.void.creditNo !== "" && i.void.date <= asOf) {
      raw.push({ date: i.void.date, kind: "credit", doc: i.void.creditNo,
        id: i.id, charged: 0, received: i.total });
    }
  }
  const ids = new Set(mine.map((i) => i.id));
  for (const r of w.receipts.filter((x) => x.date <= asOf)) {
    const n = r.allocs.filter((x) => ids.has(x.invoiceId))
      .reduce((a, x) => a + x.amount, 0);
    if (n > 0) raw.push({ date: r.date, kind: "receipt", doc: r.ref,
      id: r.id, charged: 0, received: n });
  }
  raw.sort((a, b) => a.date.localeCompare(b.date));
  let balance = 0;
  return raw.map((x) => {
    balance += x.charged - x.received;
    return { ...x, balance };
  });
}
