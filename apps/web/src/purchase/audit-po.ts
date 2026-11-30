import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { PoAction } from "./reduce-po";

export function poAudit(_a: PoAction, _c: AuditCtx):
  AuditAddition | null {
  return null;
}
