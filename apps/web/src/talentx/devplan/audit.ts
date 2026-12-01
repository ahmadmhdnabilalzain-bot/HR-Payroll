import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { Payload } from "./model";
import type { DevAction } from "./state";

/**
 * One audit line for every development plan step. The trail is read by
 * roles that may not see a plan, so a line says who did what to "a
 * development plan": never a person's name, a goal, a note or a
 * signature's wording. An undo is its own line (the trail is append only).
 */
const TEXT: Record<Payload["kind"], [string, string]> = {
  open: ["plan-opened", "opened a development plan"],
  goal: ["goal-added", "added a goal to a development plan"],
  "goal-status": ["goal-status-changed",
    "changed the status of a goal in a development plan"],
  action: ["action-added", "added an action to a development plan"],
  "action-status": ["action-status-changed",
    "changed the status of an action in a development plan"],
  skill: ["skill-added", "added a skill to grow in a development plan"],
  checkin: ["checkin-recorded", "recorded a check-in on a development plan"],
  sign: ["signed-off", "signed off a development plan"],
};

export function devplanAudit(a: DevAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = (id: string): AuditAddition["subject"] =>
    ({ kind: "devplan", id, label: "A development plan" });
  if (a.type === "devp-undo") {
    const e = c.s.devEvents.find((x) => x.id === a.id);
    if (e === undefined) return null;
    return c.make("people.devplan-undone", "people", subject(e.id),
      `${c.who} took back a development plan step.`);
  }
  const [code, text] = TEXT[a.p.kind];
  return c.make(`people.devplan-${code}`, "people",
    subject(a.p.kind === "open" ? "new" : "step"),
    `${c.who} ${text}.`);
}
