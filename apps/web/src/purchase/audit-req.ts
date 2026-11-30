import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { ReqAction } from "./reduce-req";

export function reqAudit(_a: ReqAction, _c: AuditCtx):
  AuditAddition | null {
  return null;
}
