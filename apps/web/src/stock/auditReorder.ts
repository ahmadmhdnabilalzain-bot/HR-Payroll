import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { StockAction } from "./state";

/** The audit lines for reorder requests: counts of lines and units and
 * where the request went, never a cost or a value. */
export function auditReorder(a: StockAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who } = c;
  if (a.type === "stk-req-raise") {
    const units = a.lines.reduce((n, l) => n + l.qty, 0);
    const where = a.via === "purchase" ? "sent to Purchase as a " +
      "requisition and kept in Stock" : "kept in Stock";
    return make("pay.stock-req-raised", "pay", { kind: "stock-request",
      id: "new", label: "Reorder request" }, `${who} raised a reorder ` +
      `request for ${a.lines.length} item lines, ${units} units, ` +
      `${where}, dated ${a.date}.`);
  }
  if (a.type === "stk-req-close") {
    return make("pay.stock-req-closed", "pay", { kind: "stock-request",
      id: a.id, label: `Reorder request ${a.id}` },
    `${who} closed reorder request ${a.id}.`);
  }
  return null;
}
