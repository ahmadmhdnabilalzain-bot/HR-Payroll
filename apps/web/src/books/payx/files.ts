import {
  payxLayoutsAvailable,
  type BankLayoutPort,
  type PayxBatch,
} from "@payroll/engine";
import { maskIbanTail } from "../../demo/data/governance";
import { billTotal } from "../../payables/bills";
import type { Batch, World } from "../../payables/model";
import { bankOf, billOf, supplierOf } from "../../payables/world";
import type { PayxWorld } from "./model";

/**
 * The layouts a payment file may use. The port is `BankLayoutPort`
 * (engine books/payx.ts): when a layout registry exists (Finance B's) it
 * adds its layouts through `payxAddLayoutSource` and they appear here
 * first; with no registry the one demo layout stands alone. Nothing here
 * says a bank accepts any file.
 */
export const layoutsAvailable = (): BankLayoutPort[] =>
  payxLayoutsAvailable();

/** A signed-off batch as a layout reads it: one line per supplier. */
export interface FileBatch {
  batch: PayxBatch;
  /** Suppliers with no usable payment account: left out, and said so. */
  missing: string[];
  /** Bills in the batch with a signed credit note against them. */
  credited: string[];
}

export function fileBatchOf(w: World, b: Batch, today: string,
  x: PayxWorld): FileBatch {
  const by = new Map<string, { name: string; refs: string[]; sum: number }>();
  const credited: string[] = [];
  for (const id of b.billIds) {
    const bill = billOf(w, id);
    if (bill === undefined) continue;
    const e = by.get(bill.supplierId) ?? { name: supplierOf(w,
      bill.supplierId)?.name ?? "", refs: [], sum: 0 };
    e.refs.push(bill.number);
    e.sum += billTotal(bill);
    by.set(bill.supplierId, e);
    if (x.credits.some((c) => c.of === "ap" && c.billId === id &&
      c.state === "signed")) credited.push(bill.number);
  }
  const lines: PayxBatch["lines"][number][] = [];
  const missing: string[] = [];
  for (const [sid, e] of by) {
    const acct = bankOf(w, sid);
    const seen = b.signedAccts?.[sid];
    if (acct === null || (seen !== undefined && seen !== acct.iban)) {
      missing.push(e.name);
      continue;
    }
    lines.push({ supplierName: e.name, iban: acct.iban,
      bankName: acct.bankName, amount: BigInt(e.sum),
      reference: e.refs.join(" ") });
  }
  return { batch: { ref: b.ref, date: today, lines }, missing, credited };
}

/** The same batch with each IBAN cut to its tail, for the preview. */
export const previewBatch = (b: PayxBatch): PayxBatch => ({ ...b,
  lines: b.lines.map((l) => ({ ...l, iban: maskIbanTail(l.iban) })) });
