import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { GrAction } from "./reduce-gr";

export function grAudit(_a: GrAction, _c: AuditCtx):
  AuditAddition | null {
  return null;
}
