import { audit, type AuditDef } from "../kernel/define";
import type { ExpPolicyAction } from "./state";

/**
 * One audit line per action (EXP-011). Lines name the person and the
 * claim; never the reason's words, an amount or a limit.
 */
const TYPES: Record<ExpPolicyAction["type"], true> = {
  "exp-policy-save": true, "exp-policy-exception": true };

export const expPolicyAudit = (): AuditDef => audit<ExpPolicyAction>(TYPES,
  (a, c) => {
    switch (a.type) {
      case "exp-policy-save": return c.make("exppolicy.saved", "setup",
        { kind: "setting", id: "exppolicy", label: "Expense policy" },
        `${c.who} saved version ${c.s.expPolicy.length + 1} of the ` +
        `expense policy (${a.enabled ? "switched on" : "switched off"}).`);
      case "exp-policy-exception": return c.make(
        a.decision === "signed-off" ? "exppolicy.signed-off"
          : "exppolicy.returned", "pay",
        { kind: "expense", id: a.claimId, label: "Expense claim" },
        a.decision === "signed-off"
          ? `${c.who} signed off a policy exception on claim ` +
            `${a.claimId}, with a reason.`
          : `${c.who} returned claim ${a.claimId} to the person for a ` +
            "policy breach.");
    }
  });
