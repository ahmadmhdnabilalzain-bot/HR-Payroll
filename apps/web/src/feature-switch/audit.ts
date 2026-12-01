import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { FeatureSwitchAction } from "./state";
import { FEATURE } from "./words";

/** The audit line for a feature switch: who, which, on or off. It names
 * no amount: the switch is a flag, never a figure. */
export function featureSwitchAudit(a: FeatureSwitchAction, c: AuditCtx)
  : AuditAddition | null {
  const name = FEATURE[a.feature].title.en;
  return c.make(`setup.feature-${a.on ? "on" : "off"}`, "setup",
    { kind: "feature-switch", id: a.feature, label: name },
    `${c.who} switched ${name} ${a.on ? "on" : "off"}.`);
}
