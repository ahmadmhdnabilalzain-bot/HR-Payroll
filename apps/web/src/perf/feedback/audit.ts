import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { FeedbackAction } from "./state";

/**
 * The audit lines of continuous feedback. Feedback is private or
 * manager-only, and the trail is read by IT too, so a line names neither
 * the giver nor the recipient, and never the words written: only what
 * was done and the kind. The subject carries no person (personId null).
 * Each line is written only when the reducer accepted the action: the
 * just-made record is checked in the state after it.
 */
export function feedbackAudit(a: FeedbackAction, c: AuditCtx)
  : AuditAddition | null {
  const line = (action: string, subject: AuditAddition["subject"],
    summary: string): AuditAddition =>
    c.make(action, "people", subject, summary);
  switch (a.type) {
    case "fb-give": {
      const e = c.s.perfFeedback[0];
      if (e === undefined || e.fromId !== a.by || e.toId !== a.to ||
        e.on !== a.at) return null;
      return line("feedback.given", { kind: "feedback", id: String(e.id),
        label: "Feedback", personId: null },
      `A colleague gave ${a.kind} to a colleague.`);
    }
    case "fb-request": {
      const r = c.s.perfRequests[0];
      if (r === undefined || r.byId !== a.by || r.on !== a.at) return null;
      return line("feedback.requested", { kind: "feedback",
        id: String(r.id), label: "Feedback request", personId: null },
      `A colleague asked ${r.askedIds.length} colleague(s) for feedback.`);
    }
    case "fb-reply": {
      const e = c.s.perfFeedback[0];
      if (e === undefined || e.requestId !== a.requestId ||
        e.fromId !== a.by || e.on !== a.at) return null;
      return line("feedback.replied", { kind: "feedback",
        id: String(a.requestId), label: "Feedback request",
        personId: null },
      "A colleague replied to a feedback request from a colleague.");
    }
    case "fb-concern": {
      const k = c.s.perfConcerns[0];
      if (k === undefined || k.byId !== a.by || k.on !== a.at) return null;
      return line("feedback.concern-filed", { kind: "feedback",
        id: String(k.id), label: "Feedback concern", personId: null },
      "A colleague reported a concern about feedback.");
    }
    case "fb-concern-close": {
      const k = c.s.perfConcerns.find((x) => x.id === a.id);
      if (k === undefined || k.closedById !== a.by || k.closedOn !== a.at) {
        return null;
      }
      return line("feedback.concern-closed", { kind: "feedback",
        id: String(k.id), label: "Feedback concern", personId: null },
      `${c.who} closed a feedback concern.`);
    }
  }
}
