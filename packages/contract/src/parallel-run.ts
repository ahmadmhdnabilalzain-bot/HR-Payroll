import { z } from "zod";
import { Id, listOf, Money, Period, Timestamp } from "./primitives";
import { RuleStatus, TraceLine } from "./trace";

/** Plan 17 Task 4: the parallel-run comparison. */
export const COMPARE_LINES = ["basic", "housing", "conveyance", "medical",
  "passage", "otherAllowances", "overtime", "gross", "gpssaEmployee",
  "totalDeductions", "net"] as const;
export const CompareLineKey = z.enum(COMPARE_LINES);
export type CompareLineKey = z.infer<typeof CompareLineKey>;

/** A signed AED amount (a difference may be below zero). */
export const SignedMoney = z.string().regex(/^-?\d{1,9}\.\d{2}$/);
export type SignedMoney = z.infer<typeof SignedMoney>;

export const DiffCause = z.enum(["match", "rounding",
  "follows-from-lines", "proration-convention", "input-not-recorded",
  "unexplained"]);
export type DiffCause = z.infer<typeof DiffCause>;

export const NotComparedReason = z.enum(["EMPLOYEE_NOT_FOUND",
  "NOT_IN_PERIOD", "SALARY_NOT_SET", "NATIONAL_GPSSA_NOT_STORED",
  "ENGINE_REFUSED", "MISSING_FROM_FILE", "ROW_INVALID"]);
export type NotComparedReason = z.infer<typeof NotComparedReason>;

export const RuleRef = z.object({
  packId: z.string(),
  packVersion: z.string(),
  key: z.string(),
  status: RuleStatus,
  sourceUrl: z.string().nullable(),
  sourceNote: z.string().nullable(),
});
export type RuleRef = z.infer<typeof RuleRef>;

export const CompareLine = z.object({
  line: CompareLineKey,
  theirs: Money,
  ours: Money,
  diff: SignedMoney,
  cause: DiffCause,
  certainty: z.enum(["identified", "possible"]),
  explanation: z.string(),
  traceIds: z.array(z.string()),
  rules: z.array(RuleRef),
});
export type CompareLine = z.infer<typeof CompareLine>;

export const EmployeeComparison = z.object({
  employeeNumber: z.string(),
  employeeId: Id.nullable(),
  employeeName: z.string().nullable(),
  status: z.enum(["matched", "differs", "not-compared"]),
  notCompared: z.object({ reason: NotComparedReason,
    engineCode: z.string().nullable() }).nullable(),
  lines: z.array(CompareLine),
  trace: z.array(TraceLine),
});
export type EmployeeComparison = z.infer<typeof EmployeeComparison>;

export const MATCH_RATE_STATEMENT = "Measured on this file only: " +
  "employees whose every compared line matched exactly, out of employees " +
  "compared. Employees not compared are listed with the reason and never " +
  "counted as matched. This is not a promise about other months.";

export const ROUNDING_NOTE = "Product default, not law.";

export const ParallelRunCreate = z.object({
  importId: Id,
  period: Period,
  normalHoursPerDay: z.int().min(1).max(12),
  roundingToleranceFils: z.int().min(0).max(100).default(1),
});
export type ParallelRunCreate = z.infer<typeof ParallelRunCreate>;

const Count = z.int().min(0);
export const ParallelMeasured = z.object({ rowsInFile: Count,
  compared: Count, matched: Count, roundingOnly: Count, differs: Count,
  notCompared: Count, comparedLines: Count, exactLines: Count });
export type ParallelMeasured = z.infer<typeof ParallelMeasured>;

const summaryFields = {
  id: Id,
  importId: Id,
  period: Period,
  createdBy: Id,
  createdAt: Timestamp,
  measured: ParallelMeasured,
  statement: z.literal(MATCH_RATE_STATEMENT),
  notComputed: z.array(z.string()),
  packs: z.array(z.object({ id: z.string(), version: z.string() })),
};

export const ParallelRunSummary = z.object(summaryFields);
export type ParallelRunSummary = z.infer<typeof ParallelRunSummary>;

export const ParallelRun = z.object({ ...summaryFields,
  employees: z.array(EmployeeComparison) });
export type ParallelRun = z.infer<typeof ParallelRun>;

export const ParallelRunList = listOf(ParallelRunSummary);

/** The CSV report (a text attachment). */
export const ParallelRunCsv = z.string();
