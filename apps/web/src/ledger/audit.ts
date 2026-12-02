import type { AuditAddition } from "../demo/audit-state";
import type { Make } from "../kernel/define";
import type { LedgerAction } from "./state";
import type { DemoState } from "../demo/state";
import { SalaryFile, salaryFile } from "../tenant/say";

const SUBJECT = (id: string, label: string): AuditAddition["subject"] =>
  ({ kind: "ledger", id, label });

/**
 * The audit line for a step in the ledger: who did what to which
 * journal or month. Never an amount (the trail is read by roles that
 * may not see pay) and never a person's pay. The trail is append only,
 * and so is the ledger: a reversal is its own line.
 */
export function ledgerAudit(a: LedgerAction, s: DemoState, make: Make,
  who: string): AuditAddition | null {
  const e = a.event;
  const line = (action: string, label: string, text: string)
    : AuditAddition => make(`pay.ledger-${action}`, "pay",
    SUBJECT(String(s.nextLedger), label), `${who} ${text}`);
  switch (e.kind) {
    case "paid": return line("file-paid", SalaryFile(),
      `marked the ${salaryFile()} as paid; the clearing journal is ` +
        "posted and the reconciliation waits for the statement.");
    case "j-prepare": return line("journal-prepared", "Manual journal",
      "prepared a manual journal with a reason; it waits for a second " +
        "person to sign it off.");
    case "j-decide": return line(e.verdict === "sign"
      ? "journal-signed" : "journal-declined", "Manual journal",
    e.verdict === "sign" ? "signed off a manual journal and it posted."
      : "declined a manual journal; nothing was posted. A reason was " +
        "given.");
    case "reverse": return line("journal-reversed", "Journal",
      "reversed a posted journal with a reason; the reversal is a new " +
        "journal and the first one stays.");
    case "claim-book": return line("claim-booked", "Expense claim",
      "booked a signed-off expense claim to the ledger; its claim " +
        "journal is posted.");
    case "period-ask": return line("period-asked", "Period",
      `asked to move ${e.period} to ${e.to}; it waits for a second ` +
        "person.");
    case "map-ask": return line("map-asked", "Expense accounts",
      "asked to change the expense account map with a reason; it waits " +
        "for a second person to sign it off.");
    case "map-decide": return line(e.verdict === "sign"
      ? "map-signed" : "map-declined", "Expense accounts",
    e.verdict === "sign" ? "signed off a change to the expense account " +
      "map; it applies to claims signed off from now."
      : "declined a change to the expense account map; nothing changed. " +
        "A reason was given.");
    case "period-decide": return line(e.verdict === "sign"
      ? "period-signed" : "period-declined", "Period",
    e.verdict === "sign" ? "signed off a period move."
      : "declined a period move. A reason was given.");
  }
}
