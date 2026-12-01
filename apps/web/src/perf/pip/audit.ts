import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { PipAction } from "./state";

/** The audit line for a plan action: who, which employee, what. Every
 * action that changes a plan writes one line, and the trail only grows.
 * The plan is read from the state before the action (the trail is
 * written from it), so a new plan takes its name from the employee. */
export function pipAudit(a: PipAction, c: AuditCtx): AuditAddition | null {
  const name = (id: string): string => c.d.employee(id).name.en;
  if (a.type === "pip-open") {
    return c.make("people.pip-open", "people",
      { kind: "pip", id: String(c.s.nextPipPlan),
        label: name(a.employeeId) },
      `${c.who} opened an improvement plan for ${name(a.employeeId)}.`);
  }
  const p = c.s.perfPlans.find((x) => x.id === a.planId);
  if (p === undefined) return null;
  const subject = { kind: "pip", id: String(p.id),
    label: name(p.employeeId) };
  const verb: Record<Exclude<PipAction["type"], "pip-open">, string> = {
    "pip-goal-add": "added a goal to",
    "pip-review-save": "recorded a review in",
    "pip-ack": "acknowledged",
    "pip-reply": "sent a written reply in",
    "pip-signoff": "signed off",
    "pip-close": "recorded the outcome of",
  };
  return c.make(`people.${a.type}`, "people", subject,
    `${c.who} ${verb[a.type]} the improvement plan for ${subject.label}.`);
}
