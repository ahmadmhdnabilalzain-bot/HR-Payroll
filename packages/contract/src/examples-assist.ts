import type { ImportFinding } from "./import-findings";
import { IMPORT_FIELDS, type ImportBatch } from "./imports";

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

/** One valid example per Plan 17 schema, keyed by schema name. */
export const ASSIST_EXAMPLES: Readonly<Record<string, unknown>> = {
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
};
