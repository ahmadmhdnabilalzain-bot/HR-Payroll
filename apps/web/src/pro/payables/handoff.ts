import { addDays } from "@payroll/engine";
import { sampleIban } from "../../demo/data/governance";
import type { DemoData } from "../../demo/data/types";
import type { ProQuote } from "../../demo/pro-state";
import type { Action, DemoState } from "../../demo/state";
import { mayWork, seatOfState } from "../../payables/access";
import type { BillInput, LineInput } from "../../payables/state";
import { meOf } from "../../signoff/helpers";
import { supplierFor } from "./links";
import type { CaseView } from "../model";

/**
 * The hand-off (LEDGER 24df): the quotation Finance accepted becomes a
 * payable in supplier payables, on the case reference. The PRO firm is
 * made a supplier if it is not one yet; the bill's number is the case
 * reference and its lines are the quotation's fees, as quoted: the
 * government fee is a pass-through (out of scope), the others carry no
 * VAT claim of their own, so the bill totals exactly what Finance
 * accepted. A second person signs the bill off in payables, as for any
 * bill. Pure: it returns the actions to run, in order.
 */

/** Chart accounts the fees go to ("Government and PRO fees", and
 * "Professional and agent fees"). */
const GOV = "6410";
const AGENT = "6420";

export interface Handoff {
  supplierId: string;
  billId: string;
  actions: Action[];
}

const asFils = (n: bigint): number => Number(n);

/** The bill lines: one per fee kind with an amount. */
export function billLines(d: DemoData, q: ProQuote, ref: string)
  : LineInput[] {
  return d.pro.feeKinds.filter((k) => q.fees[k] > 0n).map((k) => ({
    description: `${d.pro.feeWord[k]}, ${ref}`, net: asFils(q.fees[k]),
    vat: 0, account: k === "government" ? GOV : AGENT, taxCode: "OOS" }));
}

/** The actions that put an accepted quotation into payables, or null
 * when the seat may not work there or Finance has not accepted. */
export function handoffOf(d: DemoData, s: DemoState, c: CaseView)
  : Handoff | null {
  const q = c.money.accepted;
  const fin = c.money.finance;
  if (q === null || fin === null || c.money.handoff !== null ||
    !mayWork(seatOfState(s))) return null;
  const me = meOf(d, s);
  const on = d.expiry.asOf;
  const found = supplierFor(s, c.case.pro.name);
  const supplierId = found ?? `sup-${s.payables.next.supplier}`;
  const billId = `bill-${s.payables.next.bill}`;
  const actions: Action[] = [];
  if (found === null) {
    actions.push({ type: "pay-supplier-add", by: me, on,
      fields: { name: c.case.pro.name, nameAr: "", trn: "", address: "" },
      acct: { acct: { iban: sampleIban(40 + s.payables.next.supplier),
        bankName: "Sample Commercial A" },
      reason: `Payment account of the PRO firm, for ${c.case.ref}` } });
  }
  const input: BillInput = { id: "", supplierId, number: c.case.ref,
    issueDate: q.on, dueDate: addDays(fin.on, 14),
    lines: billLines(d, q, c.case.ref), printedTotal: asFils(q.total),
    source: "hand", fromDraft: null, fileHash: null };
  actions.push({ type: "pay-bill-save", bill: input, by: me, on },
  { type: "pay-bill-submit", id: billId, by: me, dupReason: "" },
  { type: "pro-handoff", handoff: { caseId: c.case.id, quoteId: q.id,
    supplierId, billId, by: me, role: s.role, on } });
  return { supplierId, billId, actions };
}
