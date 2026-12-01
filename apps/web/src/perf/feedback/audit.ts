import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { FeedbackAction } from "./state";

/**
 * The audit lines of continuous feedback. Each line says who did it and
 * to whom, and the kind; never the words written. Each line is written
 * only when the reducer accepted the action: the just-made record is
 * checked in the state after it.
 */
export function feedbackAudit(a: FeedbackAction, c: AuditCtx)
  : AuditAddition | null {
  const name = (id: string): string => {
    const e = c.d.employees().find((x) => x.id === id);
    return e?.name.en ?? "a colleague";
  };
  const line = (action: string, subject: AuditAddition["subject"],
    summary: string): AuditAddition =>
    c.make(action, "people", subject, summary);
  switch (a.type) {
    case "fb-give": {
      const e = c.s.perfFeedback[0];
      if (e === undefined || e.fromId !== a.by || e.toId !== a.to ||
        e.on !== a.at) return null;
      return line("feedback.given", { kind: "feedback", id: a.to,
        label: "Feedback", personId: a.to },
      `${c.who} gave ${a.kind} to ${name(a.to)}.`);
    }
    case "fb-request": {
      const r = c.s.perfRequests[0];
      if (r === undefined || r.byId !== a.by || r.on !== a.at) return null;
      return line("feedback.requested", { kind: "feedback",
        id: String(r.id), label: "Feedback request", personId: a.by },
      `${c.who} asked ${r.askedIds.length} colleague(s) for feedback.`);
    }
    case "fb-reply": {
      const e = c.s.perfFeedback[0];
      if (e === undefined || e.requestId !== a.requestId ||
        e.fromId !== a.by || e.on !== a.at) return null;
      return line("feedback.replied", { kind: "feedback",
        id: String(a.requestId), label: "Feedback request",
        personId: e.toId },
      `${c.who} replied to a feedback request from ${name(e.toId)}.`);
    }
    case "fb-concern": {
      const k = c.s.perfConcerns[0];
      if (k === undefined || k.byId !== a.by || k.on !== a.at) return null;
      return line("feedback.concern-filed", { kind: "feedback",
        id: String(k.id), label: "Feedback concern",
        personId: a.about.kind === "person" ? a.about.personId : null },
      `${c.who} reported a concern about feedback.`);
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
