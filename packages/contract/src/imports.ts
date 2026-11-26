import { z } from "zod";
import { SifBucket, WorkerClass } from "./employee";
import { Id, listOf, Timestamp } from "./primitives";

/** Plan 17 Task 1: data import (CSV and XLSX), upload and mapping. */
export const ImportKind = z.enum(["employees", "salaries",
  "leave-balances", "attendance", "payroll-results"]);
export type ImportKind = z.infer<typeof ImportKind>;

export const ImportFormat = z.enum(["csv", "xlsx"]);
export type ImportFormat = z.infer<typeof ImportFormat>;

export const ImportStatus = z.enum(["uploaded", "mapped", "validated",
  "committed", "rolled-back", "discarded"]);
export type ImportStatus = z.infer<typeof ImportStatus>;

export const ImportFieldType = z.enum(["text", "date", "money", "int",
  "enum", "email", "country", "iban", "routing", "personId",
  "emiratesId", "time"]);
export type ImportFieldType = z.infer<typeof ImportFieldType>;

export const ImportField = z.object({
  key: z.string(),
  label: z.string(),
  required: z.boolean(),
  type: ImportFieldType,
  sensitive: z.boolean(),
  enumValues: z.array(z.string()).optional(),
});
export type ImportField = z.infer<typeof ImportField>;

type F = ImportField;
const f = (key: string, label: string, type: F["type"], o: {
  r?: boolean; s?: boolean; e?: readonly string[] } = {}): F => {
  const out: F = { key, label, required: o.r ?? false, type,
    sensitive: o.s ?? false };
  if (o.e !== undefined) out.enumValues = [...o.e];
  return out;
};
const R = { r: true };
const money = (key: string, label: string, r = false) =>
  f(key, label, "money", { r, s: true });

/** The fields of each kind, in suggestion order (R required, S sealed). */
export const IMPORT_FIELDS: Record<ImportKind, readonly ImportField[]> = {
  employees: [f("number", "Employee number", "text", R),
    f("fullName", "Full name", "text", R),
    f("fullNameAr", "Full name (Arabic)", "text"),
    f("email", "Email", "email"),
    f("jobTitle", "Job title", "text", R),
    f("nationality", "Nationality", "country", R),
    f("workerClass", "Worker class", "enum",
      { r: true, e: WorkerClass.options }),
    f("joiningDate", "Joining date", "date", R),
    f("departmentName", "Department", "text"),
    f("managerNumber", "Manager's employee number", "text"),
    f("labourPersonId", "Labour person id", "personId", { s: true }),
    f("emiratesIdNumber", "Emirates ID number", "emiratesId", { s: true }),
    f("bankRoutingCode", "Bank routing code", "routing", { s: true }),
    f("iban", "IBAN", "iban", { s: true })],
  salaries: [f("employeeNumber", "Employee number", "text", R),
    f("componentCode", "Component code", "text", R),
    f("label", "Label", "text", R),
    money("amount", "Amount", true),
    f("sifBucket", "SIF bucket", "enum", { r: true, e: SifBucket.options })],
  "leave-balances": [f("employeeNumber", "Employee number", "text", R),
    f("leaveTypeName", "Leave type", "text", R),
    f("year", "Year", "int", R),
    f("remainingDays", "Remaining days", "int", R)],
  attendance: [f("employeeNumber", "Employee number", "text", R),
    f("date", "Date", "date", R),
    f("clockIn", "Clock in", "time", R),
    f("clockOut", "Clock out", "time", R),
    f("note", "Note", "text")],
  "payroll-results": [f("employeeNumber", "Employee number", "text", R),
    money("basic", "Basic"), money("housing", "Housing"),
    money("conveyance", "Conveyance"), money("medical", "Medical"),
    money("passage", "Passage"),
    money("otherAllowances", "Other allowances"),
    money("overtime", "Overtime"), money("gross", "Gross", true),
    money("gpssaEmployee", "GPSSA (employee)"),
    money("totalDeductions", "Total deductions"),
    money("net", "Net", true)],
};

export const IMPORT_LIMITS = { maxBytes: 5242880, maxRows: 5000,
  maxColumns: 100, maxCell: 1000 } as const;
export const IMPORT_LIMITS_NOTE = "Product defaults, not law.";

/** Field key to zero-based column index. */
export const ColumnMapping = z.record(z.string(), z.int().min(0));
export type ColumnMapping = z.infer<typeof ColumnMapping>;

export const ImportUpload = z.object({
  kind: ImportKind,
  fileName: z.string().min(1).max(200),
  contentBase64: z.string().min(1),
});
export type ImportUpload = z.infer<typeof ImportUpload>;

export const MappingUpdate = z.object({ mapping: ColumnMapping });
export type MappingUpdate = z.infer<typeof MappingUpdate>;

const Count = z.int().min(0);
export const ImportCounts = z.object({ create: Count, update: Count,
  skip: Count, error: Count, warning: Count });
export type ImportCounts = z.infer<typeof ImportCounts>;

export const ImportBatch = z.object({
  id: Id,
  kind: ImportKind,
  format: ImportFormat,
  fileName: z.string(),
  sheetName: z.string().nullable(),
  rowCount: Count,
  columns: z.array(z.string().max(100)),
  suggested: ColumnMapping,
  mapping: ColumnMapping.nullable(),
  status: ImportStatus,
  counts: ImportCounts.nullable(),
  planHash: z.string().nullable(),
  createdBy: Id,
  createdAt: Timestamp,
  validatedAt: Timestamp.nullable(),
  committedAt: Timestamp.nullable(),
  rolledBackAt: Timestamp.nullable(),
});
export type ImportBatch = z.infer<typeof ImportBatch>;

export const ImportBatchList = listOf(ImportBatch);
