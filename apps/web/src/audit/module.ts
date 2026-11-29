import { defineModule, slice } from "../kernel/define";
import {
  AUDIT_INITIAL,
  type AuditAction,
  type AuditSlice,
  reduceAudit,
} from "../demo/audit-state";

declare module "../demo/state" {
  interface DemoState extends AuditSlice {}
  interface ActionMap { audit: AuditAction }
}

export default defineModule({
  id: "audit",
  slices: () => [
    slice<AuditAction>({ id: "audit", initial: AUDIT_INITIAL,
      types: {
        "audit-append": true, "audit-check": true, "audit-tamper": true,
      },
      reduce: reduceAudit }),
  ],
});
