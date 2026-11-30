import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { StockAction } from "./state";
import { itemOf, placeOf, world, xferOf } from "./world";

/**
 * The audit lines for places and transfers: who did what, naming the
 * item and the places by their codes and giving unit counts. Never a
 * cost or a value. Called with the state from before the action.
 */
export function auditPlaces(a: StockAction, c: AuditCtx):
  AuditAddition | null {
  const w = world(c.s.stock);
  const { make, who } = c;
  const item = (id: string): string => itemOf(w, id)?.code ?? "an item";
  const place = (id: string): string => placeOf(w, id)?.code ?? "a place";
  const where = (id: string, label: string): AuditAddition["subject"] =>
    ({ kind: "stock-place", id, label });
  const xfer = (id: string): AuditAddition["subject"] =>
    ({ kind: "stock-transfer", id, label: `Stock transfer ${id}` });
  switch (a.type) {
    case "stk-place-add": return make("pay.stock-place-added", "pay",
      where("new", a.fields.code.toUpperCase()), `${who} added the ` +
      `stock place ${a.fields.code.toUpperCase()}, ${a.fields.name} ` +
      `(${a.fields.kind}).`);
    case "stk-place-edit": return make("pay.stock-place-edited", "pay",
      where(a.id, place(a.id)), `${who} changed the details of stock ` +
      `place ${place(a.id)}.`);
    case "stk-xfer-send": return make("pay.stock-xfer-sent", "pay",
      xfer(`xfer-${c.s.stock.next.xfer}`), `${who} sent ${a.qty} units ` +
      `of ${item(a.itemId)} from ${place(a.from)} to ${place(a.to)}, ` +
      `dated ${a.date}. They are in transit; nothing posts to the books.`);
    case "stk-xfer-receive": {
      const x = xferOf(w, a.id);
      const short = x === undefined ? 0 : x.qty - a.qty;
      return make("pay.stock-xfer-received", "pay", xfer(a.id),
        `${who} booked ${a.qty} of ${x?.qty ?? 0} units of ` +
        `${item(x?.itemId ?? "")} received at ${place(x?.to ?? "")}, ` +
        `dated ${a.date}.` + (short > 0 ? ` It came up short by ${short} ` +
          "units; the shortage is written off in the books." : ""));
    }
    case "stk-xfer-cancel": {
      const x = xferOf(w, a.id);
      return make("pay.stock-xfer-cancelled", "pay", xfer(a.id),
        `${who} cancelled a transfer of ${x?.qty ?? 0} units of ` +
        `${item(x?.itemId ?? "")}, dated ${a.date}. The stock went back ` +
        `to ${place(x?.from ?? "")}.`);
    }
    default: return null;
  }
}
