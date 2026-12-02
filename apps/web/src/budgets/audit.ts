import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import { accountOf } from "../ledger/accounts";
import type { BudgetsAction } from "./state";
import { budgetOf, world } from "./world";

/** Every decline says that a reason was given, never what it said. */
const GIVEN = " A reason was given.";

/**
 * The audit line for each step in Budgets: who did what to which
 * budget. Names and numbers only, never an amount. A refused step writes
 * none (the reducer returned the same state; audit-actions checks it).
 * Called with the state from before the action.
 */
export function budgetsAudit(a: BudgetsAction, c: AuditCtx):
  AuditAddition | null {
  const w = world(c.s.budgets);
  const { make, who } = c;
  const name = (id: string): string => {
    const b = budgetOf(w, id);
    return b === undefined ? "a budget" : `the ${b.year} budget, ` +
      `version ${b.version}`;
  };
  const bud = (id: string): AuditAddition["subject"] => ({ kind: "budget",
    id, label: budgetOf(w, id) === undefined ? "A budget" :
      `Budget ${budgetOf(w, id)!.year}, version ${budgetOf(w, id)!.version}` });
  const acct = (code: string): string => accountOf(code)?.name ?? code;
  switch (a.type) {
    case "bud-new": return make("pay.budget-started", "pay",
      { kind: "budget", id: "new", label: `Budget ${a.year}` },
      `${who} started a new version of the ${a.year} budget. It is a ` +
      "draft and changes nothing until it is signed off.");
    case "bud-cc-save": return make("pay.budget-edited", "pay", bud(a.id),
      `${who} changed the lines of ${a.cc} in ${name(a.id)}.`);
    case "bud-submit": return make("pay.budget-sent", "pay", bud(a.id),
      `${who} sent ${name(a.id)} for sign-off.`);
    case "bud-takeback": return make("pay.budget-taken-back", "pay",
      bud(a.id), `${who} took back ${name(a.id)} before it was decided.`);
    case "bud-decide": return make(a.verdict === "sign-off"
      ? "pay.budget-signed-off" : "pay.budget-declined", "pay", bud(a.id),
    `${who} ${a.verdict === "sign-off" ? "signed off" : "declined"} ` +
      `${name(a.id)}.` + (a.verdict === "decline" ? GIVEN : ""));
    case "bud-discard": return make("pay.budget-discarded", "pay",
      bud(a.id), `${who} discarded a draft of ${name(a.id)}.`);
    case "bud-reason": return make("pay.budget-reason-added", "pay",
      { kind: "budget", id: `${a.year}`, label: `Budget ${a.year}` },
      `${who} gave a reason for the variance on ${a.cc}, ` +
      `${acct(a.account)}, for ${a.period}.`);
    case "bud-reason-decide": {
      const r = c.s.budgets.reasons.find((x) => x.id === a.id);
      return make(a.verdict === "sign-off" ? "pay.budget-reason-signed-off"
        : "pay.budget-reason-declined", "pay",
      { kind: "budget", id: `${r?.year ?? ""}`, label: "Budget variance" },
      `${who} ${a.verdict === "sign-off" ? "signed off" : "declined"} a ` +
        `reason for ${r?.cc ?? "a cost centre"}.` +
        (a.verdict === "decline" ? GIVEN : ""));
    }
    case "bud-settings": return make("pay.budget-settings", "pay",
      { kind: "budget", id: "settings", label: "Budget variance rules" },
      `${who} changed the variance rules for budgets` +
      (a.settings.reasonSignOff ? "; a second person signs reasons off."
        : "; one person may give a reason."));
  }
}
