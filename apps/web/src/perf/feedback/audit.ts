import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { FeedbackAction } from "./state";

/**
 * The audit lines of continuous feedback. Feedback is private or
 * manager-only, and the trail is read by IT too, so a line names neither
 * the giver nor the recipient, and never the words written: only what
 * was done and the kind. The subject carries no person (personId null).
 *
 * The provider passes the state BEFORE the action, and the reducer makes
 * the new record with the counter `nextFeedback` of that state. So each
 * handler names the record by that counter, not by searching the state
 * after the action. The dispatcher writes a line only when the reducer
 * changed the state, so a refused action writes nothing.
 */
export function feedbackAudit(a: FeedbackAction, c: AuditCtx)
  : AuditAddition | null {
  const line = (action: string, subject: AuditAddition["subject"],
    summary: string): AuditAddition =>
    c.make(action, "people", subject, summary);
  const made = String(c.s.nextFeedback);
  switch (a.type) {
    case "fb-give":
      return line("feedback.given", { kind: "feedback", id: made,
        label: "Feedback", personId: null },
      `A colleague gave ${a.kind} to a colleague.`);
    case "fb-request":
      return line("feedback.requested", { kind: "feedback", id: made,
        label: "Feedback request", personId: null },
      `A colleague asked ${new Set(a.askedIds).size} colleague(s) ` +
        "for feedback.");
    case "fb-reply":
      return line("feedback.replied", { kind: "feedback",
        id: String(a.requestId), label: "Feedback request",
        personId: null },
      "A colleague replied to a feedback request from a colleague.");
    case "fb-concern":
      return line("feedback.concern-filed", { kind: "feedback", id: made,
        label: "Feedback concern", personId: null },
      "A colleague reported a concern about feedback.");
    case "fb-concern-close": {
      if (!c.s.perfConcerns.some((x) => x.id === a.id)) return null;
      return line("feedback.concern-closed", { kind: "feedback",
        id: String(a.id), label: "Feedback concern", personId: null },
      `${c.who} closed a feedback concern.`);
    }
  }
}
