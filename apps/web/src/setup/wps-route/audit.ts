import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { WpsRouteAction } from "./state";

/**
 * The audit line for a change of the salary file route. It names the
 * old and the new route and never an amount. The registry writes a
 * line only when the state moved, so a refused or same-value change
 * writes nothing.
 */
export function wpsRouteAudit(a: WpsRouteAction, c: AuditCtx):
  AuditAddition | null {
  return c.make("setup.wps-route-set", "setup", { kind: "setting",
    id: "wps-route", label: "Salary file route" },
  `${c.who} changed the salary file route from ${a.from} to ${a.to}.`);
}
