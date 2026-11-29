import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { LeaveAdvAction } from "./state";

/**
 * The audit line for each step of a leave salary advance. It names the
 * advance by its own id and says "not a payroll" for the payment; it
 * never holds an amount, a date of leave or a reference (the trail is
 * read by roles that may not see pay). Called with the state from
 * before the action.
 */
export function leaveAdvAudit(a: LeaveAdvAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s } = c;
  if (a.type === "la-policy") {
    return make("pay.leave-advance-policy", "pay", { kind: "setting",
      id: "leave-advance", label: "Leave salary advance limits" },
    `${who} changed the limits or the chain for a leave salary advance.`);
  }
  const id = a.type === "la-send"
    ? `LA-${String(s.leaveAdv.seq).padStart(4, "0")}` : a.id;
  const subject: AuditAddition["subject"] = { kind: "leave-advance", id,
    label: `Leave salary advance ${id}` };
  const what = `a leave salary advance (${id})`;
  const last = s.leaveAdv.items.find((x) => x.id === id);
  switch (a.type) {
    case "la-send": return make("pay.leave-advance-sent", "pay", subject,
      `${who} asked for ${what}.`);
    case "la-sign": return make("pay.leave-advance-signed", "pay", subject,
      `${who} ${last !== undefined && last.signs.filter((x) => x === null)
        .length === 1 ? "gave the final sign-off to" : "checked"} ${what}.`);
    case "la-decline": return make("pay.leave-advance-declined", "pay",
      subject, `${who} declined ${what} with a reason.`);
    case "la-undo": return make("pay.leave-advance-step-undone", "pay",
      subject, `${who} took back their step on ${what}.`);
    case "la-withdraw": return make("pay.leave-advance-withdrawn", "pay",
      subject, `${who} withdrew ${what}.`);
    case "la-paid": return make("pay.leave-advance-paid", "pay", subject,
      `${who} recorded the payment of ${what}. It is not part of the ` +
      "payroll.");
  }
}
