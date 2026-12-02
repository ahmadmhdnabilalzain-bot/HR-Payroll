import { APPR_STAGES } from "./data/appraisal-rules";
import type { AppraisalAction } from "./appraisal-state";
import type { AuditAddition } from "./audit-state";
import type { DemoData } from "./data/types";
import type { DemoState } from "./state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/** Audit codes the person themself may see in a review's history. */
export const APPR_PERSON_CODES: readonly string[] = [
  "people.appraisal-self-sent", "people.appraisal-self-reopened",
  "people.appraisal-reminder", "people.appraisal-acknowledged",
  "people.appraisal-disagreed", "people.appraisal-shared"];

/**
 * The audit line for each step in an appraisal. The trail is read by
 * IT and by HR, so a line says who did what to whose review and never
 * a rating, a comment, a note or a reason for a move. A draft saved is
 * the person's own until it is sent: no line.
 */
export function appraisalAudit(a: AppraisalAction, s: DemoState,
  d: DemoData, make: Make, who: string): AuditAddition | null {
  const nameOf = (id: string): string => d.people.person(id)?.name.en
    ?? id;
  const reviewOwner = (reviewId: string): string =>
    nameOf(/(emp-\d+)$/.exec(reviewId)?.[1] ?? "");
  const rev = (id: string): AuditAddition["subject"] => ({
    kind: "appraisal", id, label: `Appraisal, ${reviewOwner(id)}` });
  const cycleName = (id: string): string =>
    (s.apprCycles[id] ?? d.appraisal.cycles().find((c) => c.id === id))
      ?.name ?? "the cycle";
  const cyc = (id: string): AuditAddition["subject"] => ({
    kind: "appraisal-cycle", id, label: cycleName(id) });
  switch (a.type) {
    case "appr-self-send": return make("people.appraisal-self-sent",
      "people", rev(a.reviewId), `${who} sent their self review.`);
    case "appr-self-reopen": return make("people.appraisal-self-reopened",
      "people", rev(a.reviewId), `${who} took back their self review to ` +
      "change it.");
    case "appr-mgr-send": return make("people.appraisal-manager-sent",
      "people", rev(a.reviewId), `${who} sent the manager review of ` +
      `${reviewOwner(a.reviewId)} to calibration.`);
    case "appr-mgr-reopen": return make("people.appraisal-manager-reopened",
      "people", rev(a.reviewId), `${who} took back the manager review of ` +
      `${reviewOwner(a.reviewId)} to change it.`);
    case "appr-move": return make("people.appraisal-rating-moved",
      "people", rev(a.move.reviewId), `${who} moved a rating of ` +
      `${reviewOwner(a.move.reviewId)} in calibration, with a reason.`);
    case "appr-move-undo": {
      const m = s.apprMoves.find((x) => x.id === a.id);
      return make("people.appraisal-move-undone", "people",
        m === undefined ? cyc("") : rev(m.reviewId), `${who} undid a ` +
        "calibration move.");
    }
    case "appr-lock": return make("people.appraisal-locked", "people",
      cyc(a.cycleId), `${who} locked the ratings of ` +
      `${cycleName(a.cycleId)}.`);
    case "appr-unlock": return make("people.appraisal-unlocked", "people",
      cyc(a.cycleId), `${who} took back the lock on the ratings of ` +
      `${cycleName(a.cycleId)}.`);
    case "appr-signoff": return make("people.appraisal-shared", "people",
      cyc(a.cycleId), `${who} signed off ${cycleName(a.cycleId)} and ` +
      "shared the results.");
    case "appr-signoff-undo": return make("people.appraisal-share-undone",
      "people", cyc(a.cycleId), `${who} took back the sign-off of ` +
      `${cycleName(a.cycleId)}.`);
    case "appr-ack": return a.ack.kind === "ack"
      ? make("people.appraisal-acknowledged", "people", rev(a.reviewId),
        `${who} acknowledged their result.`)
      : make("people.appraisal-disagreed", "people", rev(a.reviewId),
        `${who} said they disagree with their result; it went to HR.`);
    case "appr-ack-undo": return make("people.appraisal-ack-undone",
      "people", rev(a.reviewId), `${who} took back their answer to the ` +
      "result.");
    case "appr-note": return make("people.appraisal-note", "people",
      rev(a.note.reviewId), `${who} added an internal note to ` +
      `${reviewOwner(a.note.reviewId)}'s appraisal.`);
    case "appr-note-undo": return null;
    case "appr-remind": {
      const r = a.reminders[0];
      if (r === undefined) return null;
      const by = r.byId === "auto" ? "The reminder rule" : who;
      const to = a.reminders.length === 1 ? nameOf(r.toId)
        : `${a.reminders.length} people`;
      return make("people.appraisal-reminder", "people",
        r.reviewId !== null && a.reminders.length === 1 ? rev(r.reviewId)
          : cyc(r.cycleId), `${by} reminded ${to} about ` +
        `${cycleName(r.cycleId)}.`);
    }
    case "appr-remind-undo": return null;
    case "appr-stage": return make("people.appraisal-stage-opened",
      "people", cyc(a.cycleId), `${who} opened ` +
      `${APPR_STAGES.find((x) => x.id === a.stage)?.label ?? "a stage"} ` +
      `for ${cycleName(a.cycleId)}.`);
    case "appr-stage-undo": return make("people.appraisal-stage-undone",
      "people", cyc(a.cycleId), `${who} took back opening a stage of ` +
      `${cycleName(a.cycleId)}.`);
    case "appr-cycle-save": return make(a.spec.published
      ? "people.appraisal-cycle-published" : "people.appraisal-cycle-saved",
    "people", cyc(a.spec.id), `${who} ${a.spec.published ? "published"
      : "saved a draft of"} ${a.spec.name}.`);
    case "appr-cycle-remove": return make("people.appraisal-cycle-removed",
      "people", cyc(a.id), `${who} removed a draft cycle.`);
    case "appr-weight": return make("people.appraisal-weight", "people",
      cyc(a.cycleId), `${who} changed how a template weighs goals in ` +
      `${cycleName(a.cycleId)}.`);
    case "appr-proposal": return make("people.appraisal-proposal",
      "people", { kind: "appraisal-proposal", id: a.rec.key,
        label: "Proposal after an appraisal" }, `${who} ` +
      `${a.rec.decision === "task" ? "turned a proposal into a task for " +
        "sign-off" : "declined a proposal"}.`);
    case "appr-proposal-decline": return make(
      "people.appraisal-proposal-declined", "people",
      { kind: "appraisal-proposal", id: a.rec.key,
        label: "Proposal after an appraisal" }, `${who} declined a ` +
      "proposal. A reason was given.");
    case "appr-proposal-undo": return make("people.appraisal-proposal-undone",
      "people", { kind: "appraisal-proposal", id: a.key,
        label: "Proposal after an appraisal" }, `${who} undid a ` +
      "decision on a proposal.");
    case "appr-auto": return make("people.appraisal-rule", "people",
      { kind: "appraisal-rule", id: "reminders",
        label: "Appraisal reminder rule" }, `${who} turned the ` +
      `appraisal reminder rule ${a.on ? "on" : "off"}.`);
    case "appr-self-save":
    case "appr-mgr-save": return null;
  }
}
