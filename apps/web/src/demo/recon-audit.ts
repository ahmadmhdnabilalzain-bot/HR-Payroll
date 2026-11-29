import type { AuditAddition } from "./audit-state";
import type { DemoData } from "./data/types";
import type { ReconAction } from "./recon-state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * The audit line for each step of a bank reconciliation: statement
 * loaded, lines matched, an exception settled, a rule learned, sent
 * for sign-off, signed off, and each undo (the trail is append only).
 * No amount, IBAN or bank reference is ever written.
 */
export function reconAudit(a: ReconAction, d: DemoData, make: Make,
  who: string): AuditAddition | null {
  const sub = (period: string): AuditAddition["subject"] => ({
    kind: "reconciliation", id: period, label: "Bank reconciliation, " +
      d.recon.label(period as "2026-10") });
  const month = (p: string): string => d.recon.label(p as "2026-10");
  switch (a.type) {
    case "recon-load": return make("pay.recon-loaded", "pay",
      sub(a.period), `${who} loaded the bank statement for ` +
      `${month(a.period)}: ${a.loaded.file}.`);
    case "recon-unload": return make("pay.recon-unloaded", "pay",
      sub(a.period), `${who} took back the bank statement for ` +
      `${month(a.period)}.`);
    case "recon-resolve": {
      const n = a.entries.length;
      const kinds = [...new Set(a.entries.map((e) =>
        d.recon.resolutionWord[e.res.kind].toLowerCase()))].join(", ");
      return make("pay.recon-resolved", "pay", sub(a.period),
        `${who} settled ${n === 1 ? "one exception" : `${String(n)} ` +
          "exceptions"} in the ${month(a.period)} reconciliation: ` +
        `${kinds}.`);
    }
    case "recon-unresolve": return make("pay.recon-unresolved", "pay",
      sub(a.period), `${who} reopened ${a.ids.length === 1
        ? "one exception" : `${String(a.ids.length)} exceptions`} in ` +
      `the ${month(a.period)} reconciliation.`);
    case "recon-match": return make("pay.recon-matched", "pay",
      sub(a.period), `${who} matched a statement line to a payment by ` +
      `hand in the ${month(a.period)} reconciliation.`);
    case "recon-unmatch": return make("pay.recon-unmatched", "pay",
      sub(a.period), `${who} undid a hand match in the reconciliation.`);
    case "recon-rule-add": return make("pay.recon-rule-learned", "pay",
      { kind: "reconciliation", id: "rules",
        label: "Bank reconciliation rules" },
      `${who} taught the reconciliation a rule: ${a.rule.label}.`);
    case "recon-rule-remove": return make("pay.recon-rule-removed", "pay",
      { kind: "reconciliation", id: "rules",
        label: "Bank reconciliation rules" },
      `${who} removed a reconciliation rule.`);
    case "recon-ready": return make("pay.recon-prepared", "pay",
      sub(a.period), `${who} sent the ${month(a.period)} bank ` +
      "reconciliation for sign off.");
    case "recon-unready": return make("pay.recon-prepared-undone", "pay",
      sub(a.period), `${who} took back the ${month(a.period)} bank ` +
      "reconciliation from sign off.");
    case "recon-sign": return make("pay.recon-signed-off", "pay",
      sub(a.period), `${who} signed off the ${month(a.period)} bank ` +
      "reconciliation. The period is locked.");
    case "recon-unsign": return make("pay.recon-sign-off-undone", "pay",
      sub(a.period), `${who} took back the sign off of the ` +
      `${month(a.period)} bank reconciliation.`);
  }
}
