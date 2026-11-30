import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { StockAction } from "./state";

/** STUB: its slice fills this in (null: not mine, or no line). */
export function auditReorder(_a: StockAction, _c: AuditCtx):
  AuditAddition | null {
  return null;
}
