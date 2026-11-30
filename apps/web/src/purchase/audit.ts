import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import { grAudit } from "./audit-gr";
import { poAudit } from "./audit-po";
import { reqAudit } from "./audit-req";
import type { PurchaseAction } from "./state";
import { GR_TYPES } from "./reduce-gr";
import { PO_TYPES } from "./reduce-po";

/** The audit line of each step: the area that owns the action writes it.
 * Names and numbers only, never an amount. Called with the state from
 * before the action. */
export function purchaseAudit(a: PurchaseAction, c: AuditCtx):
  AuditAddition | null {
  if ((GR_TYPES as readonly string[]).includes(a.type)) {
    return grAudit(a as Parameters<typeof grAudit>[0], c);
  }
  if ((PO_TYPES as readonly string[]).includes(a.type)) {
    return poAudit(a as Parameters<typeof poAudit>[0], c);
  }
  return reqAudit(a as Parameters<typeof reqAudit>[0], c);
}
