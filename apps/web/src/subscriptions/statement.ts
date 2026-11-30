import { billPeriod, daysBetween } from "@payroll/engine";
import type { DemoState } from "../demo/state";
import { invoiceOf } from "./ports";
import type { Bill, Contract, Fils, SubsState } from "./model";
import { vatOf as totalsOf } from "./vat";

/**
 * Pure data behind the billing, statement and renewal screens: what each
 * bill is worth with VAT, where its Sales invoice stands, and what a
 * customer has been billed, has paid and still owes. Nothing here posts.
 */
export type InvoiceShown = "none" | "draft" | "issued" | "part-paid" |
  "paid" | "void" | "opening";

export interface BillRow {
  bill: Bill;
  contract: Contract;
  vat: Fils;
  total: Fils;
  shown: InvoiceShown;
  number: string;
  received: Fils;
  owed: Fils;
}

/** One bill with its VAT, its invoice state and what is received. */
export function billRow(s: DemoState, c: Contract, b: Bill): BillRow {
  const f = invoiceOf(s, b.invoiceId);
  const t = totalsOf(b.net, c.taxCode, f?.date ?? b.on);
  if (b.opening) {
    return { bill: b, contract: c, vat: t.vat, total: t.total,
      shown: "opening", number: "", received: t.total, owed: 0 };
  }
  if (f === null) {
    return { bill: b, contract: c, vat: t.vat, total: t.total,
      shown: "none", number: "", received: 0, owed: 0 };
  }
  const shown: InvoiceShown = f.voided ? "void" : !f.issued ? "draft"
    : f.received >= f.total && f.total > 0 ? "paid"
      : f.received > 0 ? "part-paid" : "issued";
  const live = f.issued && !f.voided;
  return { bill: b, contract: c, vat: t.vat, total: t.total, shown,
    number: f.number, received: live ? f.received : 0,
    owed: live ? Math.max(0, f.total - f.received) : 0 };
}

export function billRows(s: DemoState): BillRow[] {
  const p: SubsState = s.subs;
  const rows: BillRow[] = [];
  for (const b of p.bills) {
    const c = p.contracts.find((x) => x.id === b.contractId);
    if (c !== undefined) rows.push(billRow(s, c, b));
  }
  return rows;
}

export interface Pending { from: string; to: string; gross: Fils;
  credit: Fils; net: Fils; vat: Fils; total: Fils }

/** The cycles a billing run through `through` would bill for one contract
 * (a carried credit is used first, as the run does). */
export function pendingOf(c: Contract, through: string): Pending[] {
  const out: Pending[] = [];
  if (c.state !== "active") return out;
  let credit = c.credit;
  for (let k = c.k; out.length < 60; k++) {
    const per = billPeriod(c.anchor, c.cycle, c.price, k, c.endDate);
    if (per === null || daysBetween(per.from, through) < 0) break;
    const used = Math.min(credit, per.net);
    credit -= used;
    const net = per.net - used;
    const t = totalsOf(net, c.taxCode, through);
    out.push({ from: per.from, to: per.to, gross: per.net, credit: used,
      net, vat: t.vat, total: t.total });
  }
  return out;
}

/** The statement key of a party: its Sales id, or its encoded name. */
export const keyOf = (c: Contract): string =>
  c.party.id ?? encodeURIComponent(c.party.name);

const same = (a: string, b: string): boolean => {
  try { return a === b || decodeURIComponent(a) === decodeURIComponent(b); }
  catch { return a === b; }
};

export const contractsOfKey = (p: SubsState, key: string): Contract[] =>
  p.contracts.filter((c) => same(keyOf(c), key));

export interface CustomerLine { key: string; name: string;
  contracts: number; billed: Fils; received: Fils; owed: Fils }

export function customerLines(s: DemoState): CustomerLine[] {
  const rows = billRows(s);
  const out = new Map<string, CustomerLine>();
  for (const c of s.subs.contracts) {
    const k = keyOf(c);
    const x = out.get(k) ?? { key: k, name: c.party.name, contracts: 0,
      billed: 0, received: 0, owed: 0 };
    x.contracts += 1;
    for (const r of rows.filter((y) => y.contract.id === c.id &&
      y.shown !== "void" && y.shown !== "none" && y.shown !== "draft")) {
      x.billed += r.total;
      x.received += r.received;
      x.owed += r.owed;
    }
    out.set(k, x);
  }
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Bills of a customer, oldest service first. */
export function statementRows(s: DemoState, key: string): BillRow[] {
  const ids = new Set(contractsOfKey(s.subs, key).map((c) => c.id));
  return billRows(s).filter((r) => ids.has(r.contract.id))
    .sort((a, b) => a.bill.from.localeCompare(b.bill.from));
}

/** Does this row count as billed on a statement? Voided and not yet
 * invoiced bills do not. */
export const counts = (r: BillRow): boolean => r.shown !== "void" &&
  r.shown !== "none" && r.shown !== "draft";
