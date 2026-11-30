/**
 * One journal as the tests see it, taken from the ledger journal
 * header. Dates are "YYYY-MM-DD"; `createdAt` is an ISO instant in UTC.
 */
export interface JetEntry {
  journalId: string;
  /** The journal number as text, for the finding. */
  number: string;
  entryDate: string;
  postingDate: string;
  createdAt: string;
  memo: string | null;
  /** Total debits in fils, which equal total credits. */
  total: bigint;
  /** Typed in by a person, as opposed to raised by a business document. */
  manual: boolean;
  createdBy: string;
  preparedBy: string | null;
}

export type JetTest =
  | "LARGE_MANUAL"
  | "POSTED_AFTER_PERIOD_END"
  | "REST_DAY"
  | "RARE_PREPARER"
  | "ROUND_AMOUNT"
  | "NO_NARRATION"
  | "BACKDATED";

/** A finding: a stable code plus string params; wording is in messages. */
export interface JetFinding {
  journalId: string;
  number: string;
  test: JetTest;
  code: string;
  params: Record<string, string>;
}

export interface JetConfig {
  largeManualThreshold: bigint;
  graceDays: number;
  /** Last day of the financial year, "YYYY-MM-DD". */
  yearEnd: string;
  /** 0 Sunday ... 6 Saturday. */
  weekendDays: readonly number[];
  /** "YYYY-MM-DD" to the holiday's name. */
  holidays: Readonly<Record<string, string>>;
  roundMultiple: bigint;
  roundMinimum: bigint;
  rareMax: number;
  backdateDays: number;
  minNarrationLength: number;
  genericNarrations: readonly string[];
  utcOffsetHours: number;
}
