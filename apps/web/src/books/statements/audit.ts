import type { AuditAddition } from "../../demo/audit-state";
import type { Make } from "../../kernel/define";
import type { StatementsEvent, StatementsStatement } from "./events";

const NAME: Record<StatementsStatement, string> = {
  trial: "trial balance", income: "income statement",
  balance: "balance sheet", cash: "cash flow statement",
  account: "account statement", supplier: "supplier statement" };

const HOW = { pdf: "as a PDF", print: "for printing",
  csv: "as a CSV file", xlsx: "as an Excel file" } as const;

/**
 * The audit line for a statement produced: who took which statement for
 * which month, and whether the month before was beside it. Never an
 * amount (the trail is read by roles that may not see pay). The wording
 * says "prepared from the ledger" and nothing more.
 */
export function statementsAudit(e: StatementsEvent, make: Make,
  who: string): AuditAddition | null {
  const label = NAME[e.statement];
  const id = e.subject === null ? e.period : `${e.period}:${e.subject}`;
  return make("pay.books-statements-run", "pay",
    { kind: "ledger", id, label: "Statement" },
    `${who} produced the ${label} for ${e.period} ${HOW[e.output]}, ` +
      `prepared from the ledger${e.comparative
        ? ", with the month before beside it" : ""}.`);
}
