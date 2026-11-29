import { LEDGER_ZERO } from "@payroll/engine";
import type { OtherPosting } from "../ledger/derive";
import { stateOf, type OtherPayment, type OtherSlice } from "./model";

/**
 * THE INTERFACE FOR THE LEDGER (LEDGER 24bf). Other payments post
 * nothing themselves: this derives, from their own state, the journals
 * each step asks for, and the ledger module posts them (ledger/sources
 * reads `otherPostings`, derive.ts places them in an open month and
 * checks they balance). Because the list is derived, taking a step
 * back removes its journal at once. They are "Not a payroll": a
 * separate series (OP), never in the payroll journal, the pay file or
 * the month's headline figures.
 *
 * - signed off (all steps done): Dr the expense (5090 Other pay),
 *   Cr what is owed (2020 Accrued expenses; 2130 for a reimbursement).
 *   A rectification of a line the institution returned has no entry
 *   here: the pay run already holds it as owed (2110).
 * - paid: Dr what is owed, Cr 1090 (released, not yet cleared).
 *   A returned line is cleared from 2110, which the file's own
 *   journal left open for it.
 */
const EXPENSE = "5090";
const OWED = "2020";
const REIMBURSE = "2130";
const FILE_OWED = "2110";
const RELEASED = "1090";

const word: Record<OtherPayment["type"], string> = { bonus: "Bonus",
  commission: "Commission", reimbursement: "Reimbursement",
  rectification: "Rectification" };

const day = (iso: string): string => iso.slice(0, 10);
const lf = (n: number): bigint => BigInt(n);

function owedAccount(p: OtherPayment): string {
  if (p.type === "reimbursement") return REIMBURSE;
  return p.rect === "rejected-line" ? FILE_OWED : OWED;
}

export function otherPostings(o: OtherSlice["otherPay"]): OtherPosting[] {
  const out: OtherPosting[] = [];
  for (const p of o.items) {
    const st = stateOf(p);
    if (st !== "signed-off" && st !== "paid") continue;
    const owed = owedAccount(p);
    const label = `${p.id}: ${word[p.type]}, not a payroll`;
    const last = p.signs.at(-1);
    if (p.rect !== "rejected-line" && last !== null && last !== undefined) {
      out.push({ id: `auto:other:${p.id}:signed`, date: day(last.on),
        by: last.by, detail: label, lines: [
          { account: EXPENSE, debit: lf(p.amount), credit: LEDGER_ZERO },
          { account: owed, debit: LEDGER_ZERO, credit: lf(p.amount) }] });
    }
    if (p.paid !== null) {
      out.push({ id: `auto:other:${p.id}:paid`, date: day(p.paid.on),
        by: p.paid.by, detail: label, lines: [
          { account: owed, debit: lf(p.amount), credit: LEDGER_ZERO },
          { account: RELEASED, debit: LEDGER_ZERO,
            credit: lf(p.amount) }] });
    }
  }
  return out;
}
