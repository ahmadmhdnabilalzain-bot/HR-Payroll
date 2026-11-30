import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { rulesOf, whyNot, type RulesAction } from "./rules";

/**
 * The audit line for an alert rule step: who added, edited, switched or
 * deleted which rule, and who it tells. Never a figure or an amount: the
 * trail is read by roles that may not see spend. A refused step writes
 * no line. Called with the state from before the action.
 */
export function rulesAudit(a: RulesAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who } = c;
  const e = a.event;
  if (whyNot(c.s.insRules, e, c.s) !== null) return null;
  const subject = (id: number, label: string): AuditAddition["subject"] =>
    ({ kind: "insights", id: `rule-${id}`, label });
  if (e.kind === "add" || e.kind === "edit") {
    const id = e.kind === "add" ? c.s.insRulesNext : e.rule;
    const told = e.notify.join(", ");
    const watch = `${e.data} ${e.metric}, ${e.compare}`;
    return make(e.kind === "add" ? "setup.insights-rule-added"
      : "setup.insights-rule-edited", "setup",
    subject(id, "Alert rule"),
    `${who} ${e.kind === "add" ? "added" : "edited"} the alert rule ` +
      `"${e.name.trim()}" (${watch}), to tell: ${told}. In-app inbox only.`);
  }
  const rule = rulesOf(c.s.insRules).find((r) => r.seq === e.rule);
  const name = rule?.name ?? `#${e.rule}`;
  if (e.kind === "toggle") return make("setup.insights-rule-switched",
    "setup", subject(e.rule, "Alert rule"),
    `${who} turned the alert rule "${name}" ${e.enabled ? "on" : "off"}.`);
  return make("setup.insights-rule-deleted", "setup",
    subject(e.rule, "Alert rule"),
    `${who} deleted the alert rule "${name}".`);
}
