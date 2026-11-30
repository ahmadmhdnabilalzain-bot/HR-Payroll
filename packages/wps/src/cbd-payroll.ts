import { EngineError, fils, type Fils } from "@payroll/engine";
import { formatAmount } from "./format";

/**
 * Commercial Bank of Dubai "WPS_Format_Desc" column list, as we read
 * the bank's published specification (docs/research/
 * 2026-11-30-bank-layout-sources.md). A layout modelled on a public
 * document. It is NOT a claim that the bank accepts the file.
 *
 * The spec does not say the file type, the amount format or the
 * naming: writing CSV with two-place amounts is our reading.
 */
export const CBD_COLUMNS = [
  "EmpId", "Employee_Name", "Employee_Type", "Salary", "VariablePay",
  "AccountNo", "AGENT_BANK_RTN_CODE", "MOL_PERSONID", "Sal_Month",
  "Sal_Year", "FromDate", "ToDate", "Leave", "HousingAllowance",
  "ConveyanceAllowance", "MedicalAllowance", "AnnualPassageAllowance",
  "OvertimeAllowance", "AllOtherAllowance", "LeaveEncashment", "MOLID",
] as const;

export type CbdEmployeeType = "N" | "E" | "C";

export interface CbdRow {
  readonly empId: string;
  readonly name: string;
  /** N new, E existing, C changed (the bank's help article). */
  readonly type: CbdEmployeeType;
  /** Net amount including variable pay. */
  readonly salary: Fils;
  readonly variablePay?: Fils;
  readonly account: string;
  readonly routingCode: string;
  readonly molPersonId: string;
  readonly month: number;
  readonly year: number;
  /** ISO yyyy-mm-dd; written dd/mm/yyyy. */
  readonly from: string;
  readonly to: string;
  readonly leaveDays?: number;
  readonly housing?: Fils;
  readonly conveyance?: Fils;
  readonly medical?: Fils;
  readonly passage?: Fils;
  readonly overtime?: Fils;
  readonly otherAllowances?: Fils;
  readonly leaveEncashment?: Fils;
  /** Employer MOL id (column U). */
  readonly molId: string;
}

export interface CbdFinding {
  readonly line: number;
  readonly column: string;
  readonly message: string;
}

const bad = (m: string, value: string): EngineError =>
  new EngineError("CBD_FIELD", m, { value });

function text(v: string, max: number, what: string): string {
  if (v === "" || v.length > max || /[^\x20-\x7e]/.test(v)
    || v.includes(",")) {
    throw bad(`${what} is empty, too long or has a comma`, v);
  }
  return v;
}

function ddmmyyyy(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw bad("Date is not yyyy-mm-dd", iso);
  return `${m[3]}/${m[2]}/${m[1]}`;
}

const amt = (f: Fils | undefined): string => formatAmount(f ?? fils(0n));

export function generateCbdPayroll(rows: readonly CbdRow[]): string {
  if (rows.length === 0) throw bad("No rows", "0");
  const lines: string[] = [CBD_COLUMNS.join(",")];
  for (const r of rows) {
    if (!["N", "E", "C"].includes(r.type)) throw bad("Bad type", r.type);
    if (r.month < 1 || r.month > 12) throw bad("Bad month", `${r.month}`);
    const variable = r.variablePay ?? fils(0n);
    if (variable > r.salary) {
      throw bad("VariablePay is inside Salary", amt(variable));
    }
    lines.push([
      text(r.empId, 20, "EmpId"),
      text(r.name, 100, "Employee_Name"),
      r.type,
      amt(r.salary),
      r.variablePay === undefined ? "" : amt(variable),
      text(r.account, 30, "AccountNo"),
      text(r.routingCode, 30, "AGENT_BANK_RTN_CODE"),
      text(r.molPersonId, 35, "MOL_PERSONID"),
      String(r.month).padStart(2, "0"),
      String(r.year).padStart(4, "0"),
      ddmmyyyy(r.from),
      ddmmyyyy(r.to),
      r.leaveDays === undefined ? "" : String(r.leaveDays),
      amt(r.housing), amt(r.conveyance), amt(r.medical), amt(r.passage),
      amt(r.overtime), amt(r.otherAllowances), amt(r.leaveEncashment),
      text(r.molId, 70, "MOLID"),
    ].join(","));
  }
  return lines.join("\r\n") + "\r\n";
}

const NUM = /^\d+(\.\d{1,2})?$/;

function validDate(s: string): boolean {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (!m) return false;
  const [d, mo, y] = [+m[1]!, +m[2]!, +m[3]!];
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dim = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return mo >= 1 && mo <= 12 && d >= 1 && d <= dim[mo - 1]!;
}

export function validateCbdPayroll(src: string): CbdFinding[] {
  const out: CbdFinding[] = [];
  const lines = src.split(/\r?\n/);
  if (lines[lines.length - 1] === "") lines.pop();
  const add = (line: number, column: string, message: string): void => {
    out.push({ line, column, message });
  };
  if (lines[0] !== CBD_COLUMNS.join(",")) {
    add(1, "header", "Heading row differs from the published template");
  }
  if (lines.length < 2) add(1, "file", "No salary rows");
  lines.slice(1).forEach((l, i) => {
    const n = i + 2;
    const c = l.split(",");
    if (c.length !== CBD_COLUMNS.length) {
      add(n, "row", `Expected ${CBD_COLUMNS.length} columns`);
      return;
    }
    const len = (k: number, max: number): void => {
      if (c[k] === "" || c[k]!.length > max) {
        add(n, CBD_COLUMNS[k]!, `Required, at most ${max} characters`);
      }
    };
    len(0, 20); len(1, 100); len(5, 30); len(6, 30); len(7, 35);
    len(20, 70);
    if (!["N", "E", "C"].includes(c[2]!)) {
      add(n, "Employee_Type", "N, E or C");
    }
    for (const k of [3, 4, 13, 14, 15, 16, 17, 18, 19]) {
      if (!(k === 4 && c[k] === "") && !NUM.test(c[k]!)) {
        add(n, CBD_COLUMNS[k]!, "Non-negative number");
      }
    }
    if (NUM.test(c[3]!) && NUM.test(c[4]!) && +c[4]! > +c[3]!) {
      add(n, "VariablePay", "Must be included in Salary");
    }
    if (!/^(0[1-9]|1[0-2])$/.test(c[8]!)) add(n, "Sal_Month", "Two digits");
    if (!/^\d{4}$/.test(c[9]!)) add(n, "Sal_Year", "Four digits");
    for (const k of [10, 11]) {
      if (!validDate(c[k]!)) add(n, CBD_COLUMNS[k]!, "dd/mm/yyyy");
    }
    if (c[12] !== "" && !/^\d+$/.test(c[12]!)) add(n, "Leave", "Number");
  });
  return out;
}
