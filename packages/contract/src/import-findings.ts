import { z } from "zod";
import { ImportBatch, ImportCounts } from "./imports";
import { Id } from "./primitives";

/** Plan 17 Task 2: row findings and the dry run. */
export const FindingCode = z.enum(["REQUIRED_COLUMN_UNMAPPED",
  "REQUIRED_MISSING", "INVALID_DATE", "INVALID_MONEY", "NEGATIVE_AMOUNT",
  "INVALID_INT", "INVALID_ENUM", "INVALID_EMAIL", "INVALID_COUNTRY",
  "INVALID_IBAN", "IBAN_CHECKSUM", "INVALID_ROUTING", "INVALID_PERSON_ID",
  "INVALID_EMIRATES_ID", "INVALID_TIME", "OVERNIGHT_ASSUMED",
  "FUTURE_DATE", "DAY_FIRST_ASSUMED", "DUPLICATE_IN_FILE",
  "UNKNOWN_EMPLOYEE", "UNKNOWN_DEPARTMENT", "UNKNOWN_MANAGER",
  "UNKNOWN_LEAVE_TYPE", "BASIC_COMPONENT_REQUIRED", "DUPLICATE_COMPONENT",
  "ALREADY_RECORDED", "NO_CHANGE"]);
export type FindingCode = z.infer<typeof FindingCode>;

export const ImportFinding = z.object({
  row: z.int().min(1),
  column: z.int().nullable(),
  field: z.string().nullable(),
  code: FindingCode,
  severity: z.enum(["error", "warning"]),
  message: z.string(),
});
export type ImportFinding = z.infer<typeof ImportFinding>;

export const ImportPlanRow = z.object({
  row: z.int().min(1),
  action: z.enum(["create", "update", "skip"]),
  entityKey: z.string(),
});
export type ImportPlanRow = z.infer<typeof ImportPlanRow>;

/** The most findings one dry run returns (the CSV download has all). */
export const MAX_FINDINGS = 1000;

export const ImportDryRun = z.object({
  batchId: Id,
  status: z.enum(["validated", "mapped"]),
  planHash: z.string().nullable(),
  counts: ImportCounts,
  findings: z.array(ImportFinding).max(MAX_FINDINGS),
  findingsTruncated: z.int().min(0),
  rows: z.array(ImportPlanRow),
});
export type ImportDryRun = z.infer<typeof ImportDryRun>;

/** A text attachment (the findings CSV). */
export const ImportFindingsCsv = z.string();

/** Plan 17 Task 3: commit, rollback by batch and the import report. */
export const CommitRequest = z.object({
  planHash: z.string().regex(/^[0-9a-f]{64}$/),
});
export type CommitRequest = z.infer<typeof CommitRequest>;

export const RollbackRequest = z.object({
  reason: z.string().trim().min(3).max(500),
});
export type RollbackRequest = z.infer<typeof RollbackRequest>;

export const RollbackBlocker = z.object({
  code: z.enum(["PAY_RUN_AFTER_IMPORT", "EMPLOYEE_IN_USE",
    "CHANGED_SINCE_IMPORT"]),
  entityId: Id.nullable(),
  tables: z.array(z.string()),
});
export type RollbackBlocker = z.infer<typeof RollbackBlocker>;

export const ImportEntityType = z.enum(["employee", "salary", "bank",
  "leave-adjustment", "attendance"]);
export type ImportEntityType = z.infer<typeof ImportEntityType>;

export const ImportReportRow = z.object({
  row: z.int().min(1),
  action: z.enum(["create", "update", "skip"]),
  entityType: ImportEntityType,
  entityId: Id.nullable(),
});
export type ImportReportRow = z.infer<typeof ImportReportRow>;

export const ImportReport = z.object({
  batch: ImportBatch,
  rows: z.array(ImportReportRow),
  rollback: z.object({ possible: z.boolean(),
    blockers: z.array(RollbackBlocker) }),
});
export type ImportReport = z.infer<typeof ImportReport>;
