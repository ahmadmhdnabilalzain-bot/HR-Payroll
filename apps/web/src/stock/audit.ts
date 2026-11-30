import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { StockAction } from "./state";
import { auditCount } from "./auditCount";
import { auditPlaces } from "./auditPlaces";
import { auditReorder } from "./auditReorder";
import { auditRes } from "./auditRes";
import { itemOf, moveOf, world } from "./world";

/**
 * The audit line for each step in Stock: who did what to which item or
 * movement. It names the item by its code and says how many units; it
 * never holds a cost or a value. A void is its own line (the trail is
 * append only). Called with the state from before the action.
 */
export function stockAudit(a: StockAction, c: AuditCtx):
  AuditAddition | null {
  const w = world(c.s.stock);
  const { make, who } = c;
  const code = (id: string): string => itemOf(w, id)?.code ?? "an item";
  const item = (id: string, label: string): AuditAddition["subject"] =>
    ({ kind: "stock-item", id, label });
  const move = (id: string): AuditAddition["subject"] => ({
    kind: "stock-movement", id, label: `Stock movement ${id}` });
  switch (a.type) {
    case "stk-item-add": return make("pay.stock-item-added", "pay",
      item("new", a.fields.code.toUpperCase()), `${who} added the stock ` +
      `item ${a.fields.code.toUpperCase()}, ${a.fields.name}.`);
    case "stk-item-edit": return make("pay.stock-item-edited", "pay",
      item(a.id, code(a.id)), `${who} changed the details of stock item ` +
      `${code(a.id)}.`);
    case "stk-in": return make("pay.stock-in", "pay",
      item(a.itemId, code(a.itemId)), `${who} recorded ${a.qty} units ` +
      `of ${code(a.itemId)} received, dated ${a.date}. It posts to the ` +
      "books as goods received.");
    case "stk-out": return make("pay.stock-out", "pay",
      item(a.itemId, code(a.itemId)), `${who} recorded ${a.qty} units ` +
      `of ${code(a.itemId)} out (${a.reason}), dated ${a.date}.`);
    case "stk-adjust": return make("pay.stock-adjusted", "pay",
      item(a.itemId, code(a.itemId)), `${who} adjusted ${code(a.itemId)} ` +
      `by ${a.qty} units (${a.reason}), dated ${a.date}, with a reason.`);
    case "stk-void": {
      const m = moveOf(w, a.id);
      return make("pay.stock-voided", "pay", move(a.id),
        `${who} took back a stock movement of ${code(m?.itemId ?? "")} ` +
        "with a reason. The first movement stays; a counter-movement " +
        "was added.");
    }
    default:
      return auditPlaces(a, c) ?? auditRes(a, c) ?? auditCount(a, c) ??
        auditReorder(a, c);
  }
}
