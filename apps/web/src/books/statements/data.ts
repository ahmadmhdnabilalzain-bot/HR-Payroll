import {
  type StatementsJournal,
  type StatementsSupplierDoc,
} from "@payroll/engine";
import type { Journal } from "../../ledger/derive";
import { billTotal } from "../../payables/bills";
import type { PayablesState } from "../../payables/model";
import { world } from "../../payables/world";
import { payxWorld } from "../payx/model";
import type { BooksEvent } from "../types";

/** The journals as the engine's statements read them (posting date). */
export function journalsIn(journals: readonly Journal[])
  : StatementsJournal[] {
  return journals.map((j) => ({ id: j.id, number: j.number,
    date: j.postingDate, memo: j.memo !== "" ? j.memo : j.detail,
    lines: j.lines.map((l) => ({ account: l.account,
      debit: l.debit as bigint, credit: l.credit as bigint })) }));
}

/**
 * A supplier's documents: each booked or paid bill from payables, and
 * each paid batch's share for this supplier; from the books log, the
 * signed credit notes against those bills, and the signed foreign
 * bills with their signed credit notes and payments (in AED, as
 * booked). A bill counts on its document date; a payment on the day it
 * was marked as paid. Unsigned and declined documents do not count.
 */
export function supplierDocs(p: PayablesState,
  log: readonly BooksEvent[], supplierId: string)
  : StatementsSupplierDoc[] {
  const w = world(p);
  const mine = w.bills.filter((b) => b.supplierId === supplierId);
  const docs: StatementsSupplierDoc[] = mine
    .filter((b) => b.state === "booked" || b.state === "paid")
    .map((b) => ({ id: b.id, date: b.issueDate, kind: "bill" as const,
      ref: b.number, amount: BigInt(billTotal(b)) }));
  for (const batch of w.batches) {
    if (batch.state !== "paid" || batch.paidOn === null) continue;
    const share = mine.filter((b) => batch.billIds.includes(b.id))
      .reduce((a, b) => a + BigInt(billTotal(b)), 0n);
    if (share > 0n) {
      docs.push({ id: batch.id, date: batch.paidOn, kind: "payment",
        ref: batch.ref, amount: share });
    }
  }
  const ids = new Set(mine.map((b) => b.id));
  const px = payxWorld(log);
  for (const c of px.credits) {
    if (c.state !== "signed" || c.of !== "ap" || !ids.has(c.billId)) {
      continue;
    }
    docs.push({ id: c.id, date: c.date, kind: "credit-note",
      ref: c.number, amount: c.amount });
  }
  for (const b of px.fx) {
    if (b.supplierId !== supplierId || b.state !== "signed") continue;
    docs.push({ id: b.id, date: b.issueDate, kind: "bill",
      ref: b.number, amount: b.gross });
    for (const c of b.credits.filter((x) => x.state === "signed")) {
      if (c.aed > 0n) {
        docs.push({ id: c.id, date: c.date, kind: "credit-note",
          ref: c.number, amount: c.aed });
      }
    }
    for (const y of b.pays) {
      if (y.step === null) continue;
      docs.push({ id: y.id, date: y.paidOn, kind: "payment",
        ref: b.number, amount: y.step.bookedAed + y.step.vat });
    }
  }
  return docs;
}
