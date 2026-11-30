import { isValidIsoDate } from "../dates";
import { EngineError } from "../errors";
import type { WorkerClass } from "../gratuity";
import type { LeaveShare } from "../leave-accrual";
import type { Fils } from "../money";
import type { RulePack } from "../rules/types";
import { calculateSettlement, type SettlementResult } from "../settlement";
import { EXIT_ROUTES, type ExitRoute } from "../termination";
import type { TraceLine } from "../trace-types";
import { readTable } from "./csv";

/**
 * Bulk final settlement from an imported file (LEDGER 24da row 26).
 * Each row names a leaver, the last working day, the route by which
 * employment ends, the unpaid leave days and the unused annual leave
 * days. Every row is checked on its own and every problem is reported
 * with its row and column; a good row is worked out by the same
 * `calculateSettlement` the one-person settlement uses, so unpaid
 * leave comes off the service exactly as the gratuity pack says
 * (`unpaidDaysExcluded`, DL 33/2021 Art 51(4)). Nothing here guesses:
 * the route's own lines (notice, warning allowance) are left to the
 * settlement document of each person, and said so.
 */
export const SETTLE_COLUMNS = ["employee_id", "last_day", "reason",
  "unpaid_leave_days", "unused_leave_days"] as const;

/** The most rows one file may hold. */
export const SETTLE_MAX_ROWS = 500;

/** What the caller knows of a person, from the employee record. */
export interface LeaverFacts {
  joiningDate: string;
  lastBasicMonthly: Fils;
  workerClass: WorkerClass;
  /** True when the person already has a settlement (worked out on
   * their own page, or booked in an earlier batch). */
  settled: boolean;
}

export type SettleProblem =
  | "missing-column" | "no-rows" | "too-many-rows" | "bad-file"
  | "need-employee" | "unknown-employee" | "duplicate" | "settled"
  | "bad-date" | "before-joining" | "bad-reason" | "bad-unpaid"
  | "unpaid-over-service" | "bad-unused" | "engine";

/** One problem: where it is and a stable code the screen words. */
export interface RowProblem {
  /** The file's row (1 is the header); 0 for the file as a whole. */
  line: number;
  column: string | null;
  code: SettleProblem;
  /** The value as typed, or the missing column's name. */
  value: string;
}

export interface SettleRowInput {
  employeeId: string;
  lastDay: string;
  reason: ExitRoute;
  unpaidLeaveDays: number;
  /** Hundredths of a day: "12.5" is 1250. */
  unusedLeaveHundredths: number;
}

export interface SettleRow {
  line: number;
  input: SettleRowInput;
  result: SettlementResult;
  trace: TraceLine[];
}

export interface SettleImport {
  rows: SettleRow[];
  problems: RowProblem[];
  /** Rows read from the file, good or not. */
  read: number;
}

const WHOLE = /^\d{1,6}$/;
const DAYS = /^(\d{1,4})(?:\.(\d{1,2}))?$/;

/** "12.5" as 1250 hundredths; null when it is not such a number. */
export function hundredthsOf(text: string): number | null {
  const m = DAYS.exec(text);
  if (m === null) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "0").padEnd(2, "0"));
}

/** Unused leave as the exact share calculateSettlement takes. */
export const leaveShare = (h: number): LeaveShare =>
  ({ num: BigInt(h), den: 100n });

const isRoute = (x: string): x is ExitRoute =>
  (EXIT_ROUTES as readonly string[]).includes(x);

type Cells = Record<string, string>;
type Facts = (id: string) => LeaverFacts | null;

function checkCells(line: number, c: Cells, facts: Facts,
  seen: Set<string>): RowProblem[] {
  const out: RowProblem[] = [];
  const bad = (column: string, code: SettleProblem): void => {
    out.push({ line, column, code, value: c[column] ?? "" });
  };
  const id = c["employee_id"] ?? "";
  const f = id === "" ? null : facts(id);
  if (id === "") bad("employee_id", "need-employee");
  else if (f === null) bad("employee_id", "unknown-employee");
  else if (seen.has(id)) bad("employee_id", "duplicate");
  else if (f.settled) bad("employee_id", "settled");
  const day = c["last_day"] ?? "";
  if (!isValidIsoDate(day)) bad("last_day", "bad-date");
  else if (f !== null && day < f.joiningDate) {
    bad("last_day", "before-joining");
  }
  if (!isRoute(c["reason"] ?? "")) bad("reason", "bad-reason");
  if (!WHOLE.test(c["unpaid_leave_days"] ?? "")) {
    bad("unpaid_leave_days", "bad-unpaid");
  }
  if (hundredthsOf(c["unused_leave_days"] ?? "") === null) {
    bad("unused_leave_days", "bad-unused");
  }
  return out;
}

function inputOf(c: Cells): SettleRowInput {
  return { employeeId: c["employee_id"]!, lastDay: c["last_day"]!,
    reason: c["reason"] as ExitRoute,
    unpaidLeaveDays: Number(c["unpaid_leave_days"]),
    unusedLeaveHundredths: hundredthsOf(c["unused_leave_days"]!)! };
}

/** The settlement for one checked row; an engine refusal is a problem
 * on the row (the unpaid days longer than the service, for one). */
export function settleRow(line: number, input: SettleRowInput,
  f: LeaverFacts, packs: readonly RulePack[]): SettleRow | RowProblem {
  try {
    const r = calculateSettlement({ gratuity: {
      joiningDate: f.joiningDate, lastWorkingDate: input.lastDay,
      unpaidLeaveDays: input.unpaidLeaveDays,
      lastBasicMonthly: f.lastBasicMonthly, workerClass: f.workerClass },
    unusedLeaveDays: leaveShare(input.unusedLeaveHundredths) }, packs);
    return { line, input, result: r.value, trace: r.trace };
  } catch (e) {
    if (!(e instanceof EngineError)) throw e;
    const unpaid = e.code === "INVALID_UNPAID_DAYS";
    return { line, column: unpaid ? "unpaid_leave_days" : null,
      code: unpaid ? "unpaid-over-service" : "engine",
      value: unpaid ? String(input.unpaidLeaveDays) : e.code };
  }
}

/** Read, check and work out a whole file. */
export function importSettlements(text: string, facts: Facts,
  packs: readonly RulePack[]): SettleImport {
  let table;
  try {
    table = readTable(text, SETTLE_COLUMNS);
  } catch {
    return { rows: [], read: 0, problems: [{ line: 0, column: null,
      code: "bad-file", value: "" }] };
  }
  const file = (code: SettleProblem, value: string): RowProblem =>
    ({ line: 0, column: null, code, value });
  if (table.missing.length > 0) {
    return { rows: [], read: table.rows.length, problems:
      table.missing.map((m) => file("missing-column", m)) };
  }
  if (table.rows.length === 0) {
    return { rows: [], read: 0, problems: [file("no-rows", "")] };
  }
  if (table.rows.length > SETTLE_MAX_ROWS) {
    return { rows: [], read: table.rows.length, problems:
      [file("too-many-rows", String(SETTLE_MAX_ROWS))] };
  }
  const rows: SettleRow[] = [];
  const problems: RowProblem[] = [];
  const seen = new Set<string>();
  for (const { line, cells } of table.rows) {
    const found = checkCells(line, cells, facts, seen);
    seen.add(cells["employee_id"] ?? "");
    if (found.length > 0) { problems.push(...found); continue; }
    const input = inputOf(cells);
    const r = settleRow(line, input, facts(input.employeeId)!, packs);
    if ("code" in r) problems.push(r);
    else rows.push(r);
  }
  return { rows, problems, read: table.rows.length };
}
