import { isValidIsoDate } from "@payroll/engine";
import type { LedgerEvent } from "../ledger/state";
import { maySign, type Seat } from "./access";
import { docNo, isFils, METHODS, type SalesState, type VoidInfo,
  type World } from "./model";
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
 *
 * A credit note on an issued invoice is raised by one person and posted
 * only when a second person signs it off (the same seats as the invoice
 * sign-off; never the raiser). Until then the invoice stands as it is.
 */
export function reduceMoney(p: SalesState, a: SalesAction, seat: Seat,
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
    case "sal-inv-void": return raise(p, w, a, log);
    case "sal-cn-decide": return decideCredit(p, w, a, seat, log);
    case "sal-void-undo": {
      const v = p.voids[a.id];
      // Only the raiser takes a request back, and only before it is signed
      // off: a posted credit note is a correction now, not an undo.
      if (v === undefined || v.by !== a.by || posted(v)) return p;
      const voids = { ...p.voids };
      delete voids[a.id];
      return set({ voids });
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

const posted = (v: VoidInfo): boolean => v.state === "done" &&
  v.creditNo !== "";

/**
 * Raise a void. A draft is set aside at once (it posts nothing). An issued
 * invoice is credited only by a credit note that a second person signs off
 * (`sal-cn-decide`): this raises it as waiting, and changes nothing else.
 */
function raise(p: SalesState, w: World, a: Extract<SalesAction,
  { type: "sal-inv-void" }>, log: readonly LedgerEvent[]): SalesState {
  const set = (x: Partial<SalesState>): SalesState => ({ ...p, ...x });
  const i = invoiceOf(w, a.id);
  if (i === undefined || i.void !== null || !reasonOk(a.reason) ||
    p.voids[a.id]?.state === "waiting") return p;
  const reason = clean(a.reason, 300);
  if (i.state !== "issued") {
    if (!p.invoices.some((x) => x.id === a.id)) return p;
    return set({ voids: { ...p.voids, [a.id]: { reason, by: a.by, on: a.on,
      date: a.on, creditNo: "", state: "done", decidedBy: null,
      decidedOn: null, decideReason: "" } } });
  }
  // An issued invoice is credited in full, so nothing may be in.
  if (i.received > 0 || whyNotDated(log, a.date) !== null ||
    a.date < i.date) return p;
  return set({ voids: { ...p.voids, [a.id]: { reason, by: a.by, on: a.on,
    date: a.date, creditNo: "", state: "waiting", decidedBy: null,
    decidedOn: null, decideReason: "" } } });
}

/**
 * Sign off (posts the credit note, numbered) or decline a waiting credit
 * note. The raiser may not decide it; declining needs a reason and posts
 * nothing; signing off needs the day open and nothing received.
 */
function decideCredit(p: SalesState, w: World, a: Extract<SalesAction,
  { type: "sal-cn-decide" }>, seat: Seat, log: readonly LedgerEvent[])
  : SalesState {
  const set = (x: Partial<SalesState>): SalesState => ({ ...p, ...x });
  const v = p.voids[a.id];
  const i = invoiceOf(w, a.id);
  if (v === undefined || v.state !== "waiting" || i === undefined ||
    i.state !== "issued" || !maySign(seat) || a.by === v.by) return p;
  const decided = { decidedBy: a.by, decidedOn: a.on };
  if (a.verdict === "decline") {
    if (!reasonOk(a.reason)) return p;
    return set({ voids: { ...p.voids, [a.id]: { ...v, state: "declined",
      ...decided, decideReason: clean(a.reason, 300) } } });
  }
  if (i.received > 0 || whyNotDated(log, v.date) !== null ||
    v.date < i.date) return p;
  const creditNo = docNo("CN", SEED_CN_NUMBERS + p.next.cnNo);
  return set({ voids: { ...p.voids, [a.id]: { ...v, state: "done", creditNo,
    ...decided, decideReason: "" } },
  next: { ...p.next, cnNo: p.next.cnNo + 1 } });
}

