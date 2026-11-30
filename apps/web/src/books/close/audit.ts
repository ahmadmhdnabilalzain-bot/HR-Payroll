import type { AuditAddition } from "../../demo/audit-state";
import type { Make } from "../../kernel/define";
import type { BooksDraftEvent } from "../types";

/**
 * The audit line for a step of the close: who did what to which month.
 * Never an amount. The trail is append only; a reopened month keeps the
 * closed snapshot in the books log beside the reopening.
 */
export function closeAudit(e: BooksDraftEvent, make: Make, who: string)
  : AuditAddition | null {
  const subject = (period: string): AuditAddition["subject"] =>
    ({ kind: "ledger", id: `close:${period}`, label: `Close ${period}` });
  switch (e.kind) {
    case "close-step":
      return make(e.done ? "pay.books-close-step-done"
        : "pay.books-close-step-undone", "pay", subject(e.period),
      `${who} ${e.done ? "marked" : "took back"} the close step ` +
        `"${e.step}" for ${e.period}.`);
    case "close-ask":
      return make("pay.books-close-asked", "pay", subject(e.period),
        `${who} asked to move ${e.period} to ${e.to}; the checklist as ` +
        "it stood is kept, and a second person decides.");
    case "close-reopen":
      return make("pay.books-close-reopen-asked", "pay",
        subject(e.period), `${who} asked to reopen ${e.period} with a ` +
        "reason; a second person decides and the closed snapshot stays.");
    case "close-note":
      return make("pay.books-close-note", "pay", subject(e.period),
        `${who} added a note to the close of ${e.period}.`);
    default: return null;
  }
}
