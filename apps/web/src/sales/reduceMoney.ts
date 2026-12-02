import { isValidIsoDate } from "@payroll/engine";
import type { LedgerEvent } from "../ledger/state";
import { docNo, isFils, METHODS, type SalesState } from "./model";
import {
  clean,
  cleanCustomer,
  reasonOk,
  whyNotAllocs,
  whyNotCustomer,
  whyNotDated,
} from "./rules";
import { SEED_CN_NUMBERS, SEED_RECEIPTS } from "./seed";
import type { SalesAction } from "./state";
import { customerOf, invoiceOf, receiptTotal, world } from "./world";

/**
 * Customers, voids and credit notes, receipts and the account
 * statement. Returns null for an action that is not about them, and the
 * same state for a step it refuses.
 */
export function reduceMoney(p: SalesState, a: SalesAction,
  log: readonly LedgerEvent[]): SalesState | null {
  const w = world(p);
  const set = (x: Partial<SalesState>): SalesState => ({ ...p, ...x });
  switch (a.type) {
    case "sal-customer-add": {
      if (whyNotCustomer(w, a.fields, "") !== null) return p;
      const id = `cust-${p.next.customer}`;
      return set({ customers: [...p.customers, { id,
        ...cleanCustomer(a.fields), by: a.by, on: a.on }],
      next: { ...p.next, customer: p.next.customer + 1 } });
    }
    case "sal-customer-edit": {
      if (customerOf(w, a.id) === undefined ||
        whyNotCustomer(w, a.fields, a.id) !== null) return p;
      return set({ edits: { ...p.edits, [a.id]: cleanCustomer(a.fields) } });
    }
    case "sal-inv-void": {
      const i = invoiceOf(w, a.id);
      if (i === undefined || i.void !== null || !reasonOk(a.reason)) return p;
      const mine = p.invoices.some((x) => x.id === a.id);
      if (i.state !== "issued") {
        if (!mine) return p;
        return set({ voids: { ...p.voids, [a.id]: { reason:
          clean(a.reason, 300), by: a.by, on: a.on, date: a.on,
        creditNo: "" } } });
      }
      // An issued invoice is credited in full, so nothing may be in.
      if (i.received > 0 || whyNotDated(log, a.date) !== null ||
        a.date < i.date) return p;
      return set({ voids: { ...p.voids, [a.id]: { reason:
        clean(a.reason, 300), by: a.by, on: a.on, date: a.date,
      creditNo: docNo("CN", SEED_CN_NUMBERS + p.next.cnNo) } },
      next: { ...p.next, cnNo: p.next.cnNo + 1 } });
    }
    case "sal-void-undo": {
      const v = p.voids[a.id];
      if (v === undefined || v.by !== a.by) return p;
      const last = docNo("CN", SEED_CN_NUMBERS + p.next.cnNo - 1);
      if (v.creditNo !== "" && (v.creditNo !== last ||
        whyNotDated(log, v.date) !== null)) return p;
      const voids = { ...p.voids };
      delete voids[a.id];
      return set({ voids, next: { ...p.next, cnNo: p.next.cnNo -
        (v.creditNo === "" ? 0 : 1) } });
    }
    case "sal-rcpt-add": {
      const reference = clean(a.reference, 80);
      if (!METHODS.includes(a.method) || reference.length < 3 ||
        whyNotDated(log, a.date) !== null ||
        whyNotAllocs(w, a.allocs) !== null) return p;
      const allocs = a.allocs.filter((x) => x.amount !== 0)
        .map((x) => ({ invoiceId: x.invoiceId, amount: x.amount }));
      const n = p.next.receipt;
      return set({ receipts: [...p.receipts, { id: `rcpt-${n}`,
        ref: docNo("RC", SEED_RECEIPTS.length + n), date: a.date,
        method: a.method, reference, allocs, by: a.by, on: a.on,
        reversal: null }],
      next: { ...p.next, receipt: n + 1 } });
    }
    case "sal-rcpt-undo": {
      const r = p.receipts.find((x) => x.id === a.id);
      if (r === undefined || r.by !== a.by || r.reversal !== null) return p;
      // A receipt that holds nothing never posted: it is simply removed.
      if (receiptTotal(r) === 0) {
        return set({ receipts: p.receipts.filter((x) => x.id !== a.id) });
      }
      // Once it has posted it is reversed, never deleted: its reversing
      // journal is dated on the day given, and the receipt stays in the
      // books, shown as reversed.
      if (a.date < r.date || whyNotDated(log, a.date) !== null) return p;
      return set({ receipts: p.receipts.map((x) => x.id === a.id
        ? { ...x, reversal: { by: a.by, on: a.on, date: a.date } } : x) });
    }
    case "sal-stmt-add": {
      const text = clean(a.text, 120);
      if (text === "" || !isValidIsoDate(a.date) || !isFils(a.amount) ||
        a.amount === 0) return p;
      return set({ statement: [...p.statement, { id: `sst-${p.next.stmt}`,
        date: a.date, text, amount: a.amount, by: a.by }],
      next: { ...p.next, stmt: p.next.stmt + 1 } });
    }
    default: return null;
  }
}
