import type { WordKey } from "./words";

/**
 * Other payments paid or declined before the demo day, kept for the
 * record (fictional people, amounts and references; the reference
 * format is a demo one, not a real bank's). They are not in the
 * reducer's state: nothing here reaches the ledger, the To-do, the
 * close check or any run total, and none has a step left to take. A
 * payment that is live is made on the page, like any other.
 */
export interface Earlier {
  id: string;
  type: "bonus" | "commission" | "reimbursement" | "rectification";
  /** Employee id of the person paid. */
  payee: string;
  /** Whole fils. */
  amount: number;
  note: WordKey;
  /** ISO date it was paid or declined (on or before the demo day). */
  on: string;
  state: "paid" | "declined";
  /** The payment reference, when paid. */
  ref: string | null;
  /** Why it was declined, when it was. */
  why: WordKey | null;
}

export const EARLIER: readonly Earlier[] = [
  { id: "E-01", type: "commission", payee: "emp-015", amount: 480000,
    note: "earlier.n1", on: "2026-10-09", state: "paid",
    ref: "DEMO-PAY-0517", why: null },
  { id: "E-02", type: "reimbursement", payee: "emp-031", amount: 185000,
    note: "earlier.n2", on: "2026-09-24", state: "paid",
    ref: "DEMO-PAY-0488", why: null },
  { id: "E-03", type: "bonus", payee: "emp-029", amount: 200000,
    note: "earlier.n3", on: "2026-08-20", state: "paid",
    ref: "DEMO-PAY-0431", why: null },
  { id: "E-04", type: "bonus", payee: "emp-023", amount: 300000,
    note: "earlier.n4", on: "2026-07-16", state: "paid",
    ref: "DEMO-PAY-0412", why: null },
  { id: "E-05", type: "rectification", payee: "emp-020", amount: 12000,
    note: "earlier.n5", on: "2026-08-05", state: "paid",
    ref: "DEMO-PAY-0425", why: null },
  { id: "E-06", type: "bonus", payee: "emp-021", amount: 500000,
    note: "earlier.n6", on: "2026-10-13", state: "declined", ref: null,
    why: "earlier.w6" },
  { id: "E-07", type: "reimbursement", payee: "emp-026", amount: 42000,
    note: "earlier.n7", on: "2026-09-25", state: "declined", ref: null,
    why: "earlier.w7" },
];
