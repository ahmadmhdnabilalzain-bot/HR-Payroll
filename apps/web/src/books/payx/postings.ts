import { payxAllocate } from "@payroll/engine";
import { cashAccount, type Mode } from "../../ledger/accounts";
import type { OtherPosting } from "../../ledger/derive";
import type { BooksEvent } from "../types";
import { payxWorld, type CreditView, type FxBillView } from "./model";

/**
 * The journals the supplier extras ask for (LEDGER 24dm), one per step,
 * stable id `books:payx:<kind>:<key>`, balanced, dated by the step.
 * Accounts come from the ledger's chart only: trade payables 2010, input
 * VAT held 1415, the expense accounts the lines carry, the mode's cash
 * account, and 6990 "Exchange differences" for the realised gain or loss
 * (a debit is a loss, a credit a gain). No new account is made.
 *
 * - fx bill, once signed off: Dr expense (each line at its converted AED,
 *   the rounding tie-out in the largest line), Dr 1415 (the VAT on the
 *   document), Cr 2010.
 * - fx payment: Dr 2010 (the portion booked and its VAT), Cr cash (AED
 *   paid at the payment's own rate and the VAT), the difference to 6990.
 * - credit note, once signed off: Dr 2010, Cr expense (net taken back,
 *   by account), Cr 1415 (VAT reversed pro rata).
 */
export const PAYABLES_CONTROL = "2010";
export const INPUT_VAT = "1415";
export const EXCHANGE_DIFFERENCE = "6990";

type Line = OtherPosting["lines"][number];
const dr = (account: string, n: bigint): Line =>
  ({ account, debit: n, credit: 0n });
const cr = (account: string, n: bigint): Line =>
  ({ account, debit: 0n, credit: n });

/** Same account twice becomes one line; zero lines are left out. */
function tidy(lines: readonly Line[]): Line[] {
  const by = new Map<string, Line>();
  for (const l of lines) {
    const k = `${l.account}|${l.debit > 0n ? "d" : "c"}`;
    const o = by.get(k);
    by.set(k, o === undefined ? l : { account: l.account,
      debit: o.debit + l.debit, credit: o.credit + l.credit });
  }
  return [...by.values()].filter((l) => l.debit !== 0n || l.credit !== 0n);
}

function billJournal(b: FxBillView): OtherPosting {
  const lines = [...b.conv.lines.map((l, i) =>
    dr(b.lines[i]?.account ?? "", l.aed)),
  dr(INPUT_VAT, b.vat), cr(PAYABLES_CONTROL, b.gross)];
  return { id: `books:payx:fx-bill:${b.id}`, date: b.decidedOn ?? b.on,
    by: b.decidedBy ?? b.by, detail: `${b.supplierName} ${b.number}, ` +
      `${b.currency} bill`, lines: tidy(lines) };
}

function fxCredit(c: CreditView, b: FxBillView): OtherPosting | null {
  if (c.state !== "signed" || c.aed === 0n) return null;
  const net = c.aed - c.vat;
  const parts = payxAllocate(net, b.conv.lines.map((l) => l.aed));
  const lines = [dr(PAYABLES_CONTROL, c.aed), cr(INPUT_VAT, c.vat),
    ...parts.map((p, i) => cr(b.lines[i]?.account ?? "", p))];
  return { id: `books:payx:credit:${c.id}`, date: c.decidedOn ?? c.on,
    by: c.decidedBy ?? c.by, detail: `${b.supplierName} credit note ` +
      c.number, lines: tidy(lines) };
}

function apCredit(c: CreditView): OtherPosting | null {
  if (c.state !== "signed" || c.split === null) return null;
  const lines = [dr(PAYABLES_CONTROL, c.aed), cr(INPUT_VAT, c.split.vat),
    ...c.split.byAccount.map((a) => cr(a.account, a.net))];
  return { id: `books:payx:credit:${c.id}`, date: c.decidedOn ?? c.on,
    by: c.decidedBy ?? c.by, detail: `${c.supplierName} credit note ` +
      c.number, lines: tidy(lines) };
}

export function payxPostings(log: readonly BooksEvent[], mode: Mode)
  : OtherPosting[] {
  const w = payxWorld(log);
  const out: OtherPosting[] = [];
  for (const b of w.fx) {
    if (b.state !== "signed") continue;
    out.push(billJournal(b));
    for (const p of b.pays) {
      const s = p.step;
      if (s === null) continue;
      out.push({ id: `books:payx:fx-pay:${p.id}`, date: p.paidOn,
        by: p.by, detail: `${b.supplierName} ${b.number}, paid`,
        lines: tidy([dr(PAYABLES_CONTROL, s.bookedAed + s.vat),
          cr(cashAccount(mode), s.payAed + s.vat),
          s.difference > 0n ? dr(EXCHANGE_DIFFERENCE, s.difference)
            : cr(EXCHANGE_DIFFERENCE, -s.difference)]) });
    }
    for (const c of b.credits) {
      const j = fxCredit(c, b);
      if (j !== null) out.push(j);
    }
  }
  for (const c of w.credits) {
    if (c.of !== "ap") continue;
    const j = apCredit(c);
    if (j !== null) out.push(j);
  }
  return out;
}
