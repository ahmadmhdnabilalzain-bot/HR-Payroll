import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { PayPropAction } from "./state";

/** The line's words when a decline was given a reason (never the text). */
const GIVEN = " A reason was given.";

/**
 * The audit line for every step on performance pay proposals: who did
 * what. Never an amount, a percent or a person's name (the subject id
 * carries the cycle and the person's id). An undo is its own line.
 */
export function payPropAudit(a: PayPropAction, c: AuditCtx)
  : AuditAddition | null {
  const setup = (code: string, text: string): AuditAddition =>
    c.make(`setup.payprop-${code}`, "setup", { kind: "pay-proposal-table",
      id: "table", label: "Pay proposal settings" }, `${c.who} ${text}`);
  if (a.type === "payprop-table-set") {
    return setup("table-set", "changed the rating-to-percent table.");
  }
  if (a.type === "payprop-table-undo") {
    return setup("table-undone", "took back a table change.");
  }
  if (a.type === "payprop-pool-set") {
    return setup("pool-set", "set the budget pool of a cycle.");
  }
  if (a.type === "payprop-pool-undo") {
    return setup("pool-undone", "took back a budget pool change.");
  }
  const key = "key" in a ? a.key : `${a.cycleId}:${a.employeeId}`;
  const make = (code: string, text: string): AuditAddition =>
    c.make(`pay.proposal-${code}`, "pay", { kind: "pay-proposal", id: key,
      label: "Pay proposal" }, `${c.who} ${text}`);
  switch (a.type) {
    case "payprop-prepare":
      return make("prepared", "prepared a pay proposal.");
    case "payprop-unprepare":
      return make("unprepared", "took back a prepared pay proposal.");
    case "payprop-comment":
      return make("commented", "recorded the line manager's comment.");
    case "payprop-uncomment":
      return make("uncommented", "took back the line manager's comment.");
    case "payprop-submit":
      return make("submitted", "sent a pay proposal for sign-off.");
    case "payprop-unsubmit":
      return make("unsubmitted", "took back a pay proposal from sign-off.");
    case "payprop-decide":
      return make(a.verdict === "signed" ? "signed" : "declined",
        a.verdict === "signed" ? "signed off a pay proposal."
          : "declined a pay proposal." + GIVEN);
    case "payprop-undecide":
      return make("decision-undone", "took back a decision.");
    case "payprop-book":
      return make("booked", "booked a revision proposal handed to HR. " +
        "No salary was changed.");
    case "payprop-unbook":
      return make("unbooked", "took back the booking.");
  }
}
