import { INTRANET_EXAMPLES } from "./examples-intranet";
import { CHAT_EXAMPLES } from "./examples-chat";
import type { ImportFinding } from "./import-findings";
import { IMPORT_FIELDS, type ImportBatch } from "./imports";
import {
  MATCH_RATE_STATEMENT,
  type CompareLine,
  type EmployeeComparison,
  type ParallelRunSummary,
} from "./parallel-run";

const ID = "00000000-0000-4000-8000-000000001701";
const USER = "00000000-0000-4000-8000-000000001702";
const AT = "2026-03-01T08:00:00.000Z";

const batch: ImportBatch = { id: ID, kind: "employees", format: "csv",
  fileName: "staff.csv", sheetName: null, rowCount: 3,
  columns: ["Emp No", "Name", "Job"], suggested: { number: 0 },
  mapping: { number: 0, fullName: 1, jobTitle: 2 }, status: "mapped",
  counts: null, planHash: null, createdBy: USER, createdAt: AT,
  validatedAt: null, committedAt: null, rolledBackAt: null };

const finding: ImportFinding = { row: 2, column: 3, field: "joiningDate",
  code: "INVALID_DATE", severity: "error",
  message: "\"31/02/2026\" is not a real date." };
const counts = { create: 3, update: 0, skip: 0, error: 0, warning: 0 };

const rule = { packId: "ae-payroll", packVersion: "2022.1",
  key: "prorationBasis", status: "convention" as const, sourceUrl: null,
  sourceNote: null };
const line: CompareLine = { line: "basic", theirs: "2933.33",
  ours: "2838.71", diff: "94.62", cause: "proration-convention",
  certainty: "possible", explanation: "We prorate by calendar days.",
  traceIds: ["earn.basic"], rules: [rule] };
const comparison: EmployeeComparison = { employeeNumber: "E-1",
  employeeId: USER, employeeName: "Example Employee", status: "differs",
  notCompared: null, lines: [line], trace: [] };
const measured = { rowsInFile: 1, compared: 1, matched: 0,
  roundingOnly: 0, differs: 1, notCompared: 0, comparedLines: 1,
  exactLines: 0 };
const summary: ParallelRunSummary = { id: ID, importId: ID,
  period: { year: 2026, month: 3 }, createdBy: USER, createdAt: AT,
  measured, statement: MATCH_RATE_STATEMENT, notComputed: [],
  packs: [{ id: "ae-payroll", version: "2022.1" }] };

/** One valid example per Plan 17 schema, keyed by schema name. */
export const ASSIST_EXAMPLES: Readonly<Record<string, unknown>> = {
  ...INTRANET_EXAMPLES,
  ...CHAT_EXAMPLES,
  ImportField: IMPORT_FIELDS.employees[0],
  ImportUpload: { kind: "employees", fileName: "staff.csv",
    contentBase64: "RW1wIE5vCg==" },
  MappingUpdate: { mapping: { number: 0 } },
  ImportCounts: counts,
  ImportBatch: batch,
  ImportBatchList: { items: [batch] },
  ImportFinding: finding,
  ImportPlanRow: { row: 2, action: "create", entityKey: "E-1" },
  ImportDryRun: { batchId: ID, status: "mapped", planHash: null,
    counts: { ...counts, error: 1 }, findings: [finding],
    findingsTruncated: 0, rows: [] },
  ImportFindingsCsv: "row,column,field,code,severity,message\n",
  CommitRequest: { planHash: "a".repeat(64) },
  RollbackRequest: { reason: "Wrong file" },
  RollbackBlocker: { code: "PAY_RUN_AFTER_IMPORT", entityId: null,
    tables: ["pay_runs"] },
  ImportReportRow: { row: 2, action: "create", entityType: "employee",
    entityId: USER },
  ImportReport: { batch: { ...batch, status: "committed",
    committedAt: AT }, rows: [{ row: 2, action: "create",
    entityType: "employee", entityId: USER }],
  rollback: { possible: true, blockers: [] } },
  RuleRef: rule,
  CompareLine: line,
  EmployeeComparison: comparison,
  ParallelRunCreate: { importId: ID, period: { year: 2026, month: 3 },
    normalHoursPerDay: 8, roundingToleranceFils: 1 },
  ParallelMeasured: measured,
  ParallelRunSummary: summary,
  ParallelRun: { ...summary, employees: [comparison] },
  ParallelRunList: { items: [summary] },
  ParallelRunCsv: "employee,line,theirs,ours,diff,cause,certainty," +
    "explanation\r\n",
};
