import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { Payload } from "./model";
import type { SuccAction } from "./state";

/**
 * One audit line for every succession step. The trail is read by
 * roles that may not see succession, so a line says who did what to
 * "a critical role" or "a talent pool": never a person's name, a
 * reason, a note or a readiness (the nomination itself is sensitive).
 * An undo is its own line (the trail is append only).
 */
const TEXT: Record<Payload["kind"], [string, string]> = {
  mark: ["role-marked", "marked a role as critical"],
  edit: ["role-edited",
    "changed the reason, risk or impact of a critical role"],
  unmark: ["role-unmarked", "took a role off the critical list"],
  nominate: ["successor-named", "named a successor for a critical role"],
  ready: ["successor-changed",
    "changed a successor's readiness or development action"],
  withdraw: ["successor-withdrawn",
    "withdrew a successor from a critical role"],
  pool: ["pool-created", "created a talent pool"],
  "pool-close": ["pool-closed", "closed a talent pool"],
  review: ["pool-reviewed", "set the review date of a talent pool"],
  add: ["pool-member-added", "added a member to a talent pool"],
  drop: ["pool-member-removed", "removed a member from a talent pool"],
};

const subjectOf = (k: Payload["kind"], id: string)
  : AuditAddition["subject"] => ({ kind: "succession", id, label:
  k === "pool" || k === "pool-close" || k === "review" || k === "add" ||
  k === "drop"
    ? "A talent pool" : "A critical role" });

/** The wording before the extras, kept while they are off. */
const PRE: Partial<Record<Payload["kind"], string>> = {
  edit: "changed the reason or risk of a critical role",
  ready: "changed a successor's readiness",
};

export function successionAudit(a: SuccAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.type === "succ-undo") {
    const e = c.s.succEvents.find((x) => x.id === a.id);
    if (e === undefined) return null;
    return c.make("people.succession-undone", "people",
      subjectOf(e.p.kind, e.id),
      `${c.who} took back a succession step.`);
  }
  const [code, base] = TEXT[a.p.kind];
  const ext = c.s.talentOn.succext === true;
  const text = ext ? base : PRE[a.p.kind] ?? base;
  return c.make(`people.succession-${code}`, "people",
    subjectOf(a.p.kind, a.p.kind === "pool" ? "new" : "step"),
    `${c.who} ${text}.`);
}
