import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { LabourAction, LabourKind } from "./state";

/**
 * The audit line for a labour step. The trail reaches IT and every item
 * history, so a line carries the action and the step's verb, never a
 * worker's name, a staff id, a paper, a crew or a trade. The subject is
 * the step's entry number. An undo is its own line (the trail is append
 * only).
 */
const VERB: Record<LabourKind, { did: string; label: string }> = {
  "crew-move": { did: "moved a worker between crews",
    label: "Crew change" },
  "trade-set": { did: "changed the trade entered for a person",
    label: "Trade change" },
  "renewal-book": { did: "booked renewals for papers ended or ending",
    label: "Paper renewals" },
};

export function labourAudit(a: LabourAction, c: AuditCtx)
  : AuditAddition | null {
  const kind = a.type === "labour-unlog"
    ? c.s.labour.log.find((e) => e.seq === a.seq)?.kind
    : a.entry.kind;
  if (kind === undefined) return null;
  const seq = a.type === "labour-unlog" ? a.seq : c.s.labour.next;
  const v = VERB[kind];
  const subject = { kind: "labour", id: `labour-${String(seq)}`,
    label: v.label };
  return a.type === "labour-unlog"
    ? c.make("people.labour-step-undone", "people", subject,
      `${c.who} took back a step: ${v.did}.`)
    : c.make("people.labour-step", "people", subject,
      `${c.who} ${v.did}.`);
}
