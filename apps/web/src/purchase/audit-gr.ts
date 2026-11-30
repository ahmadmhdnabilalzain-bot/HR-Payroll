import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import { world } from "../payables/world";
import { needsReason } from "./match-handoff";
import { payablesPort } from "./ports";
import type { GrAction } from "./reduce-gr";

/**
 * The audit line of each goods receipt and bill step: who did what to
 * which receipt, bill and order, and the supplier. Names and numbers
 * only (GRN-0001, PO-0003, PI-0002), never an amount or a quantity.
 * Called with the state from before the action, so a new receipt or
 * bill takes its number from the counter.
 */
export function grAudit(a: GrAction, c: AuditCtx): AuditAddition | null {
  const p = c.s.purchase;
  const { make, who } = c;
  const supName = (supplierId: string): string =>
    world(c.s.payables).suppliers.find((x) => x.id === supplierId)?.name ??
      "a supplier";
  const order = (id: string) => p.orders.find((x) => x.id === id);
  const po = (id: string): string => {
    const o = order(id);
    return o === undefined ? "an order"
      : `${o.number} (${supName(o.supplierId)})`;
  };
  const pad = (n: number): string => String(n).padStart(4, "0");
  switch (a.type) {
    case "pur-gr-receive": {
      const n = `GRN-${pad(p.next.receipt)}`;
      return make("purchase.goods-received", "pay", { kind:
        "purchase-receipt", id: `grn-${p.next.receipt}`, label: n },
      `${who} recorded ${n}: goods received against ${po(a.orderId)}.`);
    }
    case "pur-gr-undo": {
      const r = p.receipts.find((x) => x.id === a.id);
      const n = r?.number ?? "a goods receipt";
      return make("purchase.goods-receipt-undone", "pay", { kind:
        "purchase-receipt", id: a.id, label: n },
      `${who} took back ${n} on ${po(r?.orderId ?? "")}.`);
    }
    case "pur-inv-save": {
      const i = p.invoices.find((x) => x.id === a.id);
      const n = i?.number ?? `PI-${pad(p.next.invoice)}`;
      return make(a.id === "" ? "purchase.bill-entered"
        : "purchase.bill-edited", "pay", { kind: "purchase-bill",
        id: i?.id ?? `pi-${p.next.invoice}`, label: n },
      `${who} ${a.id === "" ? "entered" : "changed"} ${n}, the ` +
        `supplier's bill ${a.supplierRef.slice(0, 80)}, against ` +
        `${po(a.orderId)}, to be matched.`);
    }
    case "pur-inv-delete": {
      const i = p.invoices.find((x) => x.id === a.id);
      const n = i?.number ?? "a supplier's bill";
      return make("purchase.bill-deleted", "pay", { kind: "purchase-bill",
        id: a.id, label: n },
      `${who} deleted ${n} before it was handed over (${po(
        i?.orderId ?? "")}).`);
    }
    case "pur-inv-handoff": {
      const i = p.invoices.find((x) => x.id === a.id);
      const n = i?.number ?? "a supplier's bill";
      const pay = payablesPort().available ? world(c.s.payables) : null;
      const ex = i !== undefined && needsReason(p, i, pay);
      return make(ex ? "purchase.bill-handed-over-exception"
        : "purchase.bill-handed-over", "pay", { kind: "purchase-bill",
        id: a.id, label: n },
      `${who} handed ${n} (${po(i?.orderId ?? "")}) to Payables as a ` +
        "draft bill" + (ex ? ", with an exception: it did not match " +
          "and a reason was given." : "."));
    }
  }
  return null;
}
