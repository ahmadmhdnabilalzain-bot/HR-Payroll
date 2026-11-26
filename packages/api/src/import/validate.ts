import {
  IMPORT_FIELDS,
  type ColumnMapping,
  type ImportFinding,
  type ImportKind,
} from "@payroll/contract";
import type { Grid } from "./grid";
import type { ImportRefs } from "./refs";
import { addFinding, type Acc, type Validation } from "./validate-acc";
import { finding, readRow, type ReadRow, type Value } from
  "./validate-read";
import {
  validateAttendance,
  validateLeave,
  validatePayrollResults,
  validateSalaries,
} from "./validate-kinds";

export type { Value };
export type { PlannedRow, Validation } from "./validate-acc";

const order = (x: ImportFinding, y: ImportFinding) =>
  x.row - y.row || (x.column ?? -1) - (y.column ?? -1) ||
  (x.code < y.code ? -1 : x.code > y.code ? 1 : 0);

function unmapped(kind: ImportKind, m: ColumnMapping): ImportFinding[] {
  return IMPORT_FIELDS[kind].filter((f) => f.required &&
    m[f.key] === undefined).map((f) => finding(1, null, f,
    "REQUIRED_COLUMN_UNMAPPED", "error",
    `Choose the column for ${f.label.toLowerCase()}.`));
}

const BANK = ["bankRoutingCode", "iban"] as const;

/** Routing code and IBAN come as a pair (Task 3's bank rule). */
function bankPair(a: Acc, r: ReadRow): void {
  const [routing, iban] = BANK.map((k) => r.values[k] ?? null);
  if ((routing === null) === (iban === null)) return;
  const missing = routing === null ? "bankRoutingCode" : "iban";
  addFinding(a, r, missing, "REQUIRED_MISSING", "error",
    "Give both the bank routing code and the IBAN, or neither.");
}

function references(a: Acc, r: ReadRow, numbers: Set<string>): void {
  const dept = r.values.departmentName;
  if (typeof dept === "string" &&
    !a.refs.departments.has(dept.toLowerCase())) {
    addFinding(a, r, "departmentName", "UNKNOWN_DEPARTMENT", "error",
      "No department has this name. Create it first.");
  }
  const mgr = r.values.managerNumber;
  if (typeof mgr === "string" && !a.refs.employees.has(mgr) &&
    !numbers.has(mgr)) {
    addFinding(a, r, "managerNumber", "UNKNOWN_MANAGER", "error",
      "No employee has the manager's number.");
  }
  const joined = r.values.joiningDate;
  if (typeof joined === "string" && joined > a.refs.today) {
    addFinding(a, r, "joiningDate", "FUTURE_DATE", "warning",
      "The joining date is in the future.");
  }
}

/** Non-null fields that differ from the stored view. */
function changedValues(r: ReadRow, view: Record<string, string | null>)
  : Record<string, Value> {
  const out: Record<string, Value> = {};
  for (const [k, v] of Object.entries(r.values)) {
    if (v === null || k === "number") continue;
    const stored = view[k] ?? null;
    const cmp = k === "departmentName" ? String(v).toLowerCase() : v;
    if (stored !== cmp) out[k] = v;
  }
  return out;
}

function planEmployee(a: Acc, r: ReadRow): void {
  const number = String(r.values.number);
  const known = a.refs.employees.get(number);
  if (known === undefined) {
    a.plan.push({ row: r.row, action: "create", entityKey: number,
      entityId: null, values: r.values });
    return;
  }
  const values = changedValues(r, known.view);
  if (Object.keys(values).length === 0) {
    addFinding(a, r, null, "NO_CHANGE", "warning",
      "Nothing differs from the stored employee.");
  }
  a.plan.push({ row: r.row, entityKey: number, entityId: known.id,
    action: Object.keys(values).length === 0 ? "skip" : "update", values });
}

function validateEmployees(a: Acc, rows: ReadRow[]): void {
  const numbers = new Set(rows.map((r) => r.values.number)
    .filter((n): n is string => typeof n === "string"));
  const seen = new Set<string>();
  for (const r of rows) {
    const n = r.values.number;
    if (typeof n === "string" && seen.has(n)) {
      addFinding(a, r, "number", "DUPLICATE_IN_FILE", "error",
        "This employee number appears earlier in the file.");
    }
    if (typeof n === "string") seen.add(n);
    bankPair(a, r);
    references(a, r, numbers);
    if (!r.hasError) planEmployee(a, r);
  }
}

const RULES: Record<ImportKind, (a: Acc, rows: ReadRow[]) => void> = {
  employees: validateEmployees,
  salaries: validateSalaries,
  "leave-balances": validateLeave,
  attendance: validateAttendance,
  "payroll-results": validatePayrollResults,
};

/**
 * Pure: every finding of a mapped grid and the plan of rows to apply.
 * A required field left unmapped gives one finding per field at row 1
 * and no row checks. A row with any error has no plan entry.
 */
export function validateRows(kind: ImportKind, grid: Grid,
  m: ColumnMapping, refs: ImportRefs): Validation {
  const missing = unmapped(kind, m);
  if (missing.length > 0) return { findings: missing, plan: [] };
  const rows = grid.rows.map((r) => readRow(kind, r.rowNumber, r.cells, m));
  const a: Acc = { kind, m, refs, plan: [],
    findings: rows.flatMap((r) => r.findings) };
  RULES[kind](a, rows);
  a.findings.sort(order);
  a.plan.sort((x, y) => x.row - y.row);
  return { findings: a.findings, plan: a.plan };
}
