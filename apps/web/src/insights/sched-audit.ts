import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { SchedAction } from "./sched";

/** STUB: the slice agent replaces this file. */
export function schedAudit(_a: SchedAction, _c: AuditCtx)
  : AuditAddition | null {
  return null;
}
