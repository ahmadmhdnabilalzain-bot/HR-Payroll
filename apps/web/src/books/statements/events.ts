/** Which statement was produced. */
export type StatementsStatement = "trial" | "income" | "balance" |
  "cash" | "account" | "supplier";

/** How it left the screen: a PDF, a print, or a data file. */
export type StatementsOutput = "pdf" | "print" | "csv" | "xlsx";

export const STATEMENTS_STATEMENTS: readonly StatementsStatement[] =
  ["trial", "income", "balance", "cash", "account", "supplier"];
export const STATEMENTS_OUTPUTS: readonly StatementsOutput[] =
  ["pdf", "print", "csv", "xlsx"];

/**
 * One statement produced from the ledger: a PDF, a print or a data file
 * (LEDGER 24dm). It writes nothing to the ledger; it leaves a line in
 * the audit trail, so who took which statement for which month is on
 * record. No amount is kept. `subject` is the account code or the
 * supplier id for those two statements, else null.
 */
export type StatementsEvent = {
  kind: "statements-run";
  /** "YYYY-MM": the month the statement is for. */
  period: string;
  statement: StatementsStatement;
  output: StatementsOutput;
  /** The prior month's column was on. */
  comparative: boolean;
  subject: string | null;
};
