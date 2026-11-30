import { LEDGER_ZERO } from "@payroll/engine";
import type { OtherPosting } from "../ledger/derive";
import { runState, type BulkExitSlice } from "./model";

/**
 * The journals bulk settlements and resettlement runs ask for, derived
 * from their own state (as Other payments do, LEDGER 24bf): the ledger
 * module posts them through `others`. Derived, so taking a step back
 * removes its journal. Neither is a payroll: never in the payroll
 * journal, the pay file or the month's headline figures.
 *
 * - a batch booked: Dr 5210 Gratuity and Dr 5220 Leave (the accounts
 *   of the built-in final-settlement rule), Cr 2020 Accrued expenses.
 * - a payment at exit, and a resettlement run paid: Dr 2020, Cr 1090
 *   (released, not yet cleared).
 */
const GRATUITY = "5210";
const LEAVE = "5220";
const OWED = "2020";
const RELEASED = "1090";

const day = (iso: string): string => iso.slice(0, 10);
const n = (x: number): bigint => BigInt(x);
const z = LEDGER_ZERO;

const paidLines = (amount: number): OtherPosting["lines"] => [
  { account: OWED, debit: n(amount), credit: z },
  { account: RELEASED, debit: z, credit: n(amount) }];

export function bulkExitPostings(b: BulkExitSlice["bulkExit"])
  : OtherPosting[] {
  const out: OtherPosting[] = [];
  for (const x of b.batches.filter((y) => y.undone === null)) {
    const g = x.rows.reduce((s, r) => s + r.gratuity, 0);
    const l = x.rows.reduce((s, r) => s + r.leavePay, 0);
    out.push({ id: `auto:bulk:${x.id}:booked`, date: day(x.booked.on),
      by: x.booked.by, detail: `${x.id}: settlement batch, not a payroll`,
      lines: [{ account: GRATUITY, debit: n(g), credit: z },
        { account: LEAVE, debit: n(l), credit: z },
        { account: OWED, debit: z, credit: n(g + l) }]
        .filter((y) => y.debit !== z || y.credit !== z) });
  }
  for (const p of b.payments.filter((y) => y.undone === null)) {
    out.push({ id: `auto:bulk:${p.id}:paid`, date: day(p.made.on),
      by: p.made.by, detail: `${p.id}: paid at exit, not a payroll`,
      lines: paidLines(p.amount) });
  }
  for (const r of b.runs) {
    if (runState(r) !== "paid" || r.paid === null) continue;
    out.push({ id: `auto:bulk:${r.id}:paid`, date: day(r.paid.on),
      by: r.paid.by, detail: `${r.id}: resettlement run, not a payroll`,
      lines: paidLines(r.lines.reduce((s, x) => s + x.amount, 0)) });
  }
  return out;
}
