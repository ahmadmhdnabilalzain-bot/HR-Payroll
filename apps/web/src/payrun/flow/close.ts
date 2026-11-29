import type { DemoState } from "../../demo/state";
import { stateOf } from "../../otherpay/model";
import { CURRENT } from "../../recon/model";
import { whyNotClose, type FlowWhy, type Settling } from "./model";

/**
 * What closing the run reads: the books marked the file as paid, the
 * statement match is signed off, and every returned line is settled by
 * a paid rectification. One place, so the page, the To-do and the bell
 * agree.
 */
export interface CloseCtx {
  ledgerPaid: boolean;
  reconciled: boolean;
  by: string;
  others: Settling[];
}

export function closeCtx(s: DemoState, me: string): CloseCtx {
  return { ledgerPaid: s.ledgerLog.some((e) => e.kind === "paid" &&
    e.run === CURRENT),
  reconciled: s.recon.signed[CURRENT] !== undefined, by: me,
  others: s.otherPay.items.map((o) => ({ type: o.type, state: stateOf(o),
    line: o.line, rect: o.rect })) };
}

/** Why the run may not be closed by this person now, or null. */
export const closeWhy = (s: DemoState, me: string): FlowWhy | null =>
  whyNotClose(s.runFlow, closeCtx(s, me));
