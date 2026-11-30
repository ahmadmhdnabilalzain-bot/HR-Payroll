import { hrefOf } from "../../demo/route";
import type { ProHandoff } from "../../demo/pro-state";
import type { DemoState } from "../../demo/state";
import { billTotal } from "../../payables/bills";
import {
  billOf,
  bankOf,
  holdingBatch,
  reconcile,
  supplierOf,
  world,
} from "../../payables/world";
import type { BankView, PayableView } from "../money";

/**
 * Where a PRO case meets supplier payables (LEDGER 24df): the bill, its
 * batch, the firm's payment account and the account statement, all READ
 * from payables; nothing is copied into the case that payables could
 * contradict. Pure functions of the demo state.
 */

/** Cheque numbers by batch id, so the statement can match a cheque. */
export function chequeRefs(s: DemoState): Record<string, string> {
  const out: Record<string, string> = {};
  const w = world(s.payables);
  for (const p of Object.values(s.proPayments)) {
    if (p.method !== "cheque") continue;
    const h = s.proHandoffs[p.caseId];
    const b = h === undefined ? undefined : holdingBatch(w, h.billId);
    if (b !== undefined) out[b.id] = p.chequeNo;
  }
  return out;
}

/** The reference of the PRO case whose bill is in this batch, if any. */
export function proRefOfBatch(s: DemoState, batchId: string)
  : string | null {
  const batch = world(s.payables).batches.find((b) => b.id === batchId);
  if (batch === undefined) return null;
  const hit = Object.values(s.proHandoffs).find((h) =>
    batch.billIds.includes(h.billId));
  return hit === undefined ? null
    : s.proCases.find((c) => c.id === hit.caseId)?.ref ?? null;
}

/** The firm as a supplier already in payables, matched by name. */
export const supplierFor = (s: DemoState, firm: string): string | null =>
  world(s.payables).suppliers.find((x) =>
    x.name.trim().toLowerCase() === firm.trim().toLowerCase())?.id ?? null;

/** The bill, its batch and the firm's account, read from payables. */
export function payableOf(s: DemoState, h: ProHandoff): PayableView | null {
  const w = world(s.payables);
  const bill = billOf(w, h.billId);
  if (bill === undefined) return null;
  const sup = supplierOf(w, bill.supplierId);
  const batch = w.batches.find((b) => b.state !== "declined" &&
    b.billIds.includes(bill.id));
  const waiting = w.changes.some((c) => c.supplierId === bill.supplierId &&
    c.state === "waiting");
  return { billId: bill.id, number: bill.number, state: bill.state,
    total: billTotal(bill),
    billHref: hrefOf("payables", "bills", bill.id),
    supplierId: bill.supplierId, supplierName: sup?.name ?? "",
    supplierHref: hrefOf("payables", "suppliers", bill.supplierId),
    account: bankOf(w, bill.supplierId) !== null ? "ready"
      : waiting ? "waiting" : "none",
    batch: batch === undefined ? null : { id: batch.id, ref: batch.ref,
      state: batch.state, paidOn: batch.paidOn,
      href: hrefOf("payables", "payments", batch.id) } };
}

/** The account statement's view of the case's batch. */
export function bankOfCase(s: DemoState, payable: PayableView | null)
  : BankView {
  const w = world(s.payables);
  const rec = reconcile(w, chequeRefs(s));
  const batch = payable?.batch ?? null;
  const hit = batch === null ? undefined
    : rec.matched.find((m) => m.batchId === batch.id);
  const line = hit === undefined ? undefined
    : w.statement.find((l) => l.id === hit.lineIds[0]);
  return { state: payable?.state !== "paid" ? "none"
    : line === undefined ? "waiting" : "matched",
  on: line?.date ?? null };
}
