import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { PipAction } from "./state";

/** The subject of every plan line: a fixed phrase, never the employee. */
const SUBJECT = "An improvement plan";

/** The audit line for a plan action: who did what. Every action that
 * changes a plan writes one line, and the trail only grows. The trail
 * is read by roles that may not see a plan (IT, for one), so a line
 * names no employee and no detail of the plan. The plan is read from
 * the state before the action (the trail is written from it). */
export function pipAudit(a: PipAction, c: AuditCtx): AuditAddition | null {
  if (a.type === "pip-open") {
    return c.make("people.pip-open", "people",
      { kind: "pip", id: String(c.s.nextPipPlan), label: SUBJECT },
      `${c.who} opened an improvement plan.`);
  }
  const p = c.s.perfPlans.find((x) => x.id === a.planId);
  if (p === undefined) return null;
  const subject = { kind: "pip", id: String(p.id), label: SUBJECT };
  // The employee acts on their own plan (acknowledges it, replies): the
  // line says "The employee", not their name.
  const who = a.by === p.employeeId ? "The employee" : c.who;
  const verb: Record<Exclude<PipAction["type"], "pip-open">, string> = {
    "pip-goal-add": "added a goal to",
    "pip-review-save": "recorded a review in",
    "pip-ack": "acknowledged",
    "pip-reply": "sent a written reply in",
    "pip-signoff": "signed off",
    "pip-close": "recorded the outcome of",
  };
  return c.make(`people.${a.type}`, "people", subject,
    `${who} ${verb[a.type]} an improvement plan.`);
}
