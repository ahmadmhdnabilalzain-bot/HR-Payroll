import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { StockAction } from "./state";
import { itemOf, world } from "./world";

/** Audit lines for counts: codes and units only, never a value. */
export function auditCount(a: StockAction, c: AuditCtx):
  AuditAddition | null {
  const w = world(c.s.stock);
  const { make, who } = c;
  const count = (id: string): AuditAddition["subject"] => ({
    kind: "stock-count", id, label: `Stock count ${id}` });
  switch (a.type) {
    case "stk-count-start": return make("pay.stock-count-started", "pay",
      count(`count-${c.s.stock.next.count}`), `${who} started a stock ` +
      `count of ${a.itemIds.length} items, dated ${a.date}.`);
    case "stk-count-line": {
      const code = itemOf(w, a.itemId)?.code ?? "an item";
      return make("pay.stock-count-line", "pay", count(a.id),
        `${who} entered ${a.counted} units counted for ${code} in ` +
        `${a.id}.`);
    }
    case "stk-count-close": {
      const k = w.counts.find((x) => x.id === a.id);
      const n = k === undefined ? 0 : k.lines.filter((l) =>
        l.counted !== null && l.counted !== l.snap).length;
      return make("pay.stock-count-closed", "pay", count(a.id),
        `${who} closed stock count ${a.id}, dated ${a.date}. ${n} ` +
        "lines were adjusted.");
    }
    case "stk-count-cancel": return make("pay.stock-count-cancelled",
      "pay", count(a.id), `${who} cancelled stock count ${a.id}. ` +
      "Nothing was adjusted.");
    default: return null;
  }
}
