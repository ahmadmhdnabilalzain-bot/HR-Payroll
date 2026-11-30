import type { DemoState } from "../demo/state";
import type { EffectDef } from "../kernel/define";
import { supplierOf, world } from "../payables/world";
import type { Adapter } from "./adapter";

/**
 * Purchase <-> Payables (task 27). The hand-off itself already runs
 * through purchase's own port (`payablesPort()`, picked by the tenant
 * switch for "payables", so install and uninstall have nothing to set).
 * What the two modules leave open is what this file closes.
 *
 * SUPPLIER. Purchase keeps no supplier data: an order holds only the id
 * of a Payables supplier (name, TRN and IBAN are Payables' master), so
 * there is nothing true to build a supplier from. A hand-off whose
 * order points at a supplier Payables does not hold would leave a
 * draft bill that can never be submitted (NO_SUPPLIER) while the
 * invoice shows "handed off". The effect refuses that hand-off whole:
 * the invoice stays entered, no draft is made, no counter moves.
 *
 * STATUS AND JOURNALS need no effect: purchase reads the bill through
 * `payBillOf`, and `purchasePostings` derives the GRNI clearing from
 * the bill's state, so a take-back or undo removes it by itself.
 */
const handedNow = (prev: DemoState, next: DemoState): string[] =>
  next.purchase.invoices.filter((i) => i.state === "handed-off" &&
    i.billId !== null && prev.purchase.invoices.find((x) => x.id === i.id)
      ?.billId !== i.billId).map((i) => i.billId as string);

export const supplierEffect: EffectDef = {
  id: "purchase-payables:supplier",
  types: ["pur-inv-handoff"],
  run(prev, next) {
    if (next === prev) return next;
    const w = world(next.payables);
    const orphan = handedNow(prev, next).some((id) => {
      const b = w.bills.find((x) => x.id === id);
      return b === undefined || supplierOf(w, b.supplierId) === undefined;
    });
    return orphan ? prev : next;
  },
};

export const adapter: Adapter = {
  id: "purchase-payables",
  install: () => {},
  uninstall: () => {},
  effects: [supplierEffect],
};
