import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { AssessAction, AssessOp } from "./state";

/**
 * The audit line for every step of interviews and assessments: who did
 * what. Never a rating, a score, a link, an answer or a person's
 * private detail. An undo is its own line (the trail is append only).
 */
const TEXT: Record<AssessOp["kind"], [string, string, string]> = {
  slot: ["slot-added", "interview slot",
    "added an interview slot."],
  link: ["link-set", "interview slot",
    "set the meeting link of an interview slot."],
  card: ["scorecard-filed", "scorecard",
    "filed their scorecard for an interview."],
  set: ["set-added", "question set", "added a question set."],
  assign: ["set-assigned", "question set",
    "gave a question set to a candidate."],
  answers: ["answers-entered", "question set",
    "entered a candidate's answers to a question set."],
  mark: ["mark-set", "assessment pass mark",
    "changed the assessment pass mark."],
};

export function assessAudit(a: AssessAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.type === "assess-do") {
    const [code, label, text] = TEXT[a.op.kind];
    return c.make(`people.assess-${code}`, "people",
      { kind: "talent-assess", id: a.op.kind, label },
      `${c.who} ${text}`);
  }
  const e = c.s.assessLog.find((x) => x.seq === a.seq);
  if (e === undefined) return null;
  const [code, label, text] = TEXT[e.op.kind];
  return c.make(`people.assess-${code}-undone`, "people",
    { kind: "talent-assess", id: e.op.kind, label },
    `${c.who} took back a step: they ${text.replace(/\.$/, "")}.`);
}
