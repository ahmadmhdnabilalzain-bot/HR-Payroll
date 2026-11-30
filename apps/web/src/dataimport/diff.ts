/**
 * Shared shapes of a dry run (people file and opening balances file).
 */
export type RowStatus = "new" | "changed" | "unchanged" | "rejected";
export const STATUSES: readonly RowStatus[] = ["new", "changed",
  "unchanged", "rejected"];

export type ReasonCode =
  | "missing-id" | "bad-id" | "duplicate-in-file" | "missing-name"
  | "bad-name" | "bad-date" | "date-range" | "bad-bank" | "formula"
  | "too-many-cells" | "unknown-person" | "missing-value" | "bad-amount"
  | "bad-days" | "deductions-over-gross";

/** A reason a row was rejected; `field` names the column, never the
 * value read from it. */
export interface Reason { code: ReasonCode; field?: string }

export interface Counts {
  read: number;
  new: number;
  changed: number;
  unchanged: number;
  rejected: number;
}

export const countRows = (rows: readonly { status: RowStatus }[]): Counts => {
  const c: Counts = { read: rows.length, new: 0, changed: 0,
    unchanged: 0, rejected: 0 };
  for (const r of rows) c[r.status] += 1;
  return c;
};

/** What stops a file before any row is read. */
export type FileProblem =
  | { code: "empty" | "no-rows" | "too-big" | "too-many-rows" }
  | { code: "missing-column"; field: string };
