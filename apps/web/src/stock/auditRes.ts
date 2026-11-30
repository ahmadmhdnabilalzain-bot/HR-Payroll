import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { StockAction } from "./state";
import { itemOf, world } from "./world";

/** The audit lines for holds: codes and counts, never a cost or value.
 * Null for any other action. Called with the state from before. */
export function auditRes(a: StockAction, c: AuditCtx):
  AuditAddition | null {
  const w = world(c.s.stock);
  const { make, who } = c;
  if (a.type === "stk-res-add") {
    const code = itemOf(w, a.itemId)?.code ?? "an item";
    return make("pay.stock-res-added", "pay", { kind: "stock-item",
      id: a.itemId, label: code }, `${who} held ${a.qty} units of ` +
      `${code}, dated ${a.date}.`);
  }
  if (a.type === "stk-res-release") {
    const r = w.res.find((x) => x.id === a.id);
    const code = itemOf(w, r?.itemId ?? "")?.code ?? "an item";
    return make("pay.stock-res-released", "pay", { kind: "stock-item",
      id: r?.itemId ?? a.id, label: code }, `${who} released a hold ` +
      `of ${r?.qty ?? 0} units of ${code}, dated ${a.date}.`);
  }
  return null;
}
