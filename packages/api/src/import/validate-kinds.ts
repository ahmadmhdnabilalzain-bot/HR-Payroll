import { addFinding, type Acc, type PlannedRow } from "./validate-acc";
import type { ReadRow } from "./validate-read";

const str = (v: unknown) => typeof v === "string" ? v : null;

/** The employee of a row's number, or an UNKNOWN_EMPLOYEE error. */
function employeeOf(a: Acc, r: ReadRow): string | null {
  const n = str(r.values.employeeNumber);
  if (n === null) return null;
  const e = a.refs.employees.get(n);
  if (e !== undefined) return e.id;
  addFinding(a, r, "employeeNumber", "UNKNOWN_EMPLOYEE", "error",
    "No employee has this number.");
  return null;
}

function groupBy(rows: ReadRow[], key: (r: ReadRow) => string | null)
  : Map<string, ReadRow[]> {
  const out = new Map<string, ReadRow[]>();
  for (const r of rows) {
    const k = key(r);
    if (k === null) continue;
    out.set(k, [...out.get(k) ?? [], r]);
  }
  return out;
}

function salaryGroup(a: Acc, number: string, rows: ReadRow[]): void {
  const id = employeeOf(a, rows[0]!);
  for (const r of rows.slice(1)) employeeOf(a, r);
  const codes = new Set<string>();
  for (const r of rows) {
    const code = str(r.values.componentCode);
    if (code !== null && codes.has(code)) {
      addFinding(a, r, "componentCode", "DUPLICATE_COMPONENT", "error",
        "This component appears twice for the employee.");
    }
    if (code !== null) codes.add(code);
  }
  const basics = rows.filter((r) => r.values.componentCode === "basic");
  if (basics.length !== 1 || basics[0]!.values.sifBucket !== "fixed") {
    addFinding(a, rows[0]!, "componentCode", "BASIC_COMPONENT_REQUIRED",
      "error", "Each employee needs one basic component in bucket fixed.");
  }
  if (id === null || rows.some((r) => r.hasError)) return;
  a.plan.push({ row: rows[0]!.row, action: "update", entityKey: number,
    entityId: id, values: {}, components: rows.map((r) => ({
      code: String(r.values.componentCode), label: String(r.values.label),
      amount: r.values.amount as bigint,
      sifBucket: String(r.values.sifBucket) })) });
}

/** One update per employee: the file's set replaces the salary. */
export function validateSalaries(a: Acc, rows: ReadRow[]): void {
  const groups = groupBy(rows, (r) => str(r.values.employeeNumber));
  for (const [number, group] of groups) salaryGroup(a, number, group);
}

function leaveType(a: Acc, r: ReadRow) {
  const name = str(r.values.leaveTypeName);
  if (name === null) return null;
  const t = a.refs.leaveTypes.get(name.toLowerCase());
  if (t === undefined || !t.kept) {
    addFinding(a, r, "leaveTypeName", "UNKNOWN_LEAVE_TYPE", "error",
      t === undefined ? "No leave type has this name."
        : "This leave type keeps no balance.");
    return null;
  }
  return t.id;
}

function planLeave(a: Acc, r: ReadRow, key: string, entityKey: string,
  emp: string) {
  const stored = a.refs.balances.get(key) ?? 0;
  const delta = Number(r.values.remainingDays) - stored;
  if (!Number.isInteger(delta)) {
    addFinding(a, r, "remainingDays", "INVALID_INT", "error",
      "The stored balance has a half day. Adjust it in the app.");
    return;
  }
  const skip = delta === 0;
  if (skip) addFinding(a, r, "remainingDays", "NO_CHANGE", "warning",
    "The stored balance is already this.");
  const p: PlannedRow = { row: r.row, action: skip ? "skip" : "create",
    entityKey, entityId: emp, values: r.values, delta };
  a.plan.push(p);
}

/** Remaining days applied as an adjustment of the difference. */
export function validateLeave(a: Acc, rows: ReadRow[]): void {
  const seen = new Set<string>();
  for (const r of rows) {
    const emp = employeeOf(a, r);
    const type = leaveType(a, r);
    if (emp === null || type === null || r.hasError) continue;
    const key = `${emp}|${type}|${r.values.year}`;
    if (seen.has(key)) {
      addFinding(a, r, "employeeNumber", "DUPLICATE_IN_FILE", "error",
        "This employee, type and year appear earlier in the file.");
      continue;
    }
    seen.add(key);
    planLeave(a, r, key, `${r.values.employeeNumber}|` +
      `${String(r.values.leaveTypeName).toLowerCase()}|${r.values.year}`,
    emp);
  }
}

function attendanceChecks(a: Acc, r: ReadRow): void {
  const date = str(r.values.date);
  if (date !== null && date > a.refs.today) {
    addFinding(a, r, "date", "FUTURE_DATE", "error",
      "Attendance cannot be imported for a future day.");
  }
  const [cin, cout] = [str(r.values.clockIn), str(r.values.clockOut)];
  if (cin !== null && cout !== null && cout <= cin) {
    addFinding(a, r, "clockOut", "OVERNIGHT_ASSUMED", "warning",
      "Clock out is before clock in, so it is read as the next day.");
  }
}

export function validateAttendance(a: Acc, rows: ReadRow[]): void {
  const seen = new Set<string>();
  for (const r of rows) {
    const emp = employeeOf(a, r);
    attendanceChecks(a, r);
    if (emp === null || r.hasError) continue;
    const key = `${emp}|${r.values.date}`;
    if (seen.has(key)) {
      addFinding(a, r, "date", "DUPLICATE_IN_FILE", "error",
        "This employee and day appear earlier in the file.");
      continue;
    }
    seen.add(key);
    const recorded = a.refs.attendance.has(key);
    if (recorded) addFinding(a, r, "date", "ALREADY_RECORDED", "warning",
      "This day is already recorded; the row is skipped.");
    a.plan.push({ row: r.row, action: recorded ? "skip" : "create",
      entityKey: `${r.values.employeeNumber}|${r.values.date}`,
      entityId: emp, values: r.values });
  }
}

/** Not applied (parallel run only): rows are read and checked only. */
export function validatePayrollResults(a: Acc, rows: ReadRow[]): void {
  for (const r of rows) {
    if (r.hasError) continue;
    a.plan.push({ row: r.row, action: "skip",
      entityKey: String(r.values.employeeNumber), entityId: null,
      values: r.values });
  }
}
