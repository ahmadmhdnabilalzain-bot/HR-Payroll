import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { GratAccAction } from "./model";

/**
 * The audit line for a change of the gratuity accrual setting. It says
 * what was set (on or off, the method) and never an amount: the trail
 * is read by roles that may not see pay. Called with the state from
 * before the action; a refused change writes nothing (the registry
 * writes a line only when the state moved).
 */
export function gratAccAudit(a: GratAccAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s } = c;
  const was = s.gratAcc;
  const on = a.setting.posting ? "on" : "off";
  const what = was.posting !== a.setting.posting
    ? `turned the gratuity accrual posting ${on}`
    : "changed the gratuity accrual method";
  return make("pay.gratuity-accrual-setting", "pay", { kind: "setting",
    id: "gratuity-accrual", label: "Gratuity accrual posting" },
  `${who} ${what} (method: ${a.setting.method}).`);
}
