import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { LoanAskAction } from "./state";

/**
 * The audit line for each step of a loan request. It names the request
 * by its own id and never holds an amount, a limit or a reference (the
 * trail is read by roles that may not see pay). Called with the state
 * from before the action.
 */
export function loanAskAudit(a: LoanAskAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s } = c;
  if (a.type === "lr-policy") {
    return make("pay.loan-request-policy", "pay", { kind: "setting",
      id: "loan-request", label: "Loan request limits" },
    `${who} changed the loan limits or the chain for loan requests.`);
  }
  const id = a.type === "lr-send"
    ? `LR-${String(s.loanAsk.seq).padStart(4, "0")}` : a.id;
  const subject: AuditAddition["subject"] = { kind: "loan-request", id,
    label: `Loan request ${id}` };
  const what = `a loan request (${id})`;
  const x = s.loanAsk.items.find((y) => y.id === id);
  switch (a.type) {
    case "lr-send": return make("pay.loan-request-sent", "pay", subject,
      `${who} asked for ${what} from the portal.`);
    case "lr-sign": return make("pay.loan-request-signed", "pay", subject,
      `${who} ${x !== undefined && x.signs.filter((y) => y === null)
        .length === 1 ? "gave the final sign-off to" : "checked"} ${what}.`);
    case "lr-decline": return make("pay.loan-request-declined", "pay",
      subject, `${who} declined ${what}. A reason was given.`);
    case "lr-undo": return make("pay.loan-request-step-undone", "pay",
      subject, `${who} took back their step on ${what}.`);
    case "lr-withdraw": return make("pay.loan-request-withdrawn", "pay",
      subject, `${who} withdrew ${what}.`);
    case "lr-paid": return make("pay.loan-request-paid", "pay", subject,
      `${who} recorded the payment of ${what}.`);
  }
}
