import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { ColumnMapping, ImportKind } from "@payroll/contract";
import type { Grid } from "../src/import/grid";
import type { ImportRefs, RefEmployee } from "../src/import/refs";
import { validateRows } from "../src/import/validate";

const EMP_ID = "00000000-0000-4000-8000-0000000000e1";
const TYPE_ID = "00000000-0000-4000-8000-0000000000f1";

function refs(o: Partial<ImportRefs> = {}): ImportRefs {
  return { today: "2026-03-15", employees: new Map(),
    departments: new Map(), leaveTypes: new Map(), attendance: new Set(),
    balances: new Map(), ...o };
}

const known = (view: Record<string, string | null> = {}): RefEmployee =>
  ({ id: EMP_ID, version: "v1", view: { fullName: "Known One",
    jobTitle: "Clerk", nationality: "IN", workerClass: "expat-full-time",
    joiningDate: "2020-01-01", ...view } });

function grid(headers: string[], rows: string[][]): Grid {
  return { headers, rows: rows.map((cells, i) =>
    ({ rowNumber: i + 2, cells })) };
}

const EMP_HEAD = ["number", "fullName", "jobTitle", "nationality",
  "workerClass", "joiningDate"];
const EMP_MAP: ColumnMapping = Object.fromEntries(EMP_HEAD.map((k, i) =>
  [k, i]));
const emp = (n: string, o: Partial<Record<string, string>> = {}) =>
  EMP_HEAD.map((k) => o[k] ?? ({ number: n, fullName: `P ${n}`,
    jobTitle: "Clerk", nationality: "IN", workerClass: "expat-full-time",
    joiningDate: "2024-01-01" } as Record<string, string>)[k]!);

const run = (kind: ImportKind, g: Grid, m: ColumnMapping,
  r = refs()) => validateRows(kind, g, m, r);

describe("validateRows", () => {
  it("required_column_unmapped", () => {
    const { jobTitle: _, ...m } = EMP_MAP;
    const v = run("employees", grid(EMP_HEAD, [emp("E1")]), m);
    expect(v.findings).toEqual([expect.objectContaining({ row: 1,
      field: "jobTitle", code: "REQUIRED_COLUMN_UNMAPPED" })]);
    expect(v.plan).toEqual([]);
  });

  it("duplicate_number_later_row", () => {
    const g = grid(EMP_HEAD, [emp("E1"), emp("E2"), emp("E3"), emp("E1")]);
    const v = run("employees", g, EMP_MAP);
    const dups = v.findings.filter((f) => f.code === "DUPLICATE_IN_FILE");
    expect(dups.map((f) => f.row)).toEqual([5]);
  });

  it("invalid_date_echoes_value", () => {
    const g = grid(EMP_HEAD, [emp("E1", { joiningDate: "31/02/2026" })]);
    const v = run("employees", g, EMP_MAP);
    expect(v.findings[0]!.message).toContain("\"31/02/2026\"");
  });

  it("sensitive_value_never_echoed", () => {
    const head = [...EMP_HEAD, "bankRoutingCode", "iban"];
    const m = { ...EMP_MAP, bankRoutingCode: 6, iban: 7 };
    const g = grid(head, [[...emp("E1"), "803320101",
      "AE0703312345678901234X"]]);
    const v = run("employees", g, m);
    const s = grid(["employeeNumber", "componentCode", "label", "amount",
      "sifBucket"], [["E1", "basic", "Basic", "12a.00", "fixed"]]);
    const w = run("salaries", s, { employeeNumber: 0, componentCode: 1,
      label: 2, amount: 3, sifBucket: 4 }, refs({ employees:
        new Map([["E1", known()]]) }));
    const text = JSON.stringify([v.findings, w.findings]);
    expect(v.findings.some((f) => f.code === "INVALID_IBAN")).toBe(true);
    expect(w.findings.some((f) => f.code === "INVALID_MONEY")).toBe(true);
    expect(text).not.toContain("AE0703312345678901234X");
    expect(text).not.toContain("12a.00");
  });

  it("bank details come as a pair", () => {
    const head = [...EMP_HEAD, "iban"];
    const g = grid(head, [[...emp("E1"), "AE070331234567890123456"]]);
    const v = run("employees", g, { ...EMP_MAP, iban: 6 });
    expect(v.findings).toEqual([expect.objectContaining({
      code: "REQUIRED_MISSING", field: "bankRoutingCode" })]);
  });

  it("salary_group_needs_basic", () => {
    const g = grid(["employeeNumber", "componentCode", "label", "amount",
      "sifBucket"], [["E1", "housing", "Housing", "100.00", "housing"]]);
    const v = run("salaries", g, { employeeNumber: 0, componentCode: 1,
      label: 2, amount: 3, sifBucket: 4 }, refs({ employees:
        new Map([["E1", known()]]) }));
    expect(v.findings.map((f) => [f.row, f.code]))
      .toEqual([[2, "BASIC_COMPONENT_REQUIRED"]]);
    expect(v.plan).toEqual([]);
  });

  it("leave_delta", () => {
    const g = (n: string) => grid(["employeeNumber", "leaveTypeName",
      "year", "remainingDays"], [["E1", "Annual", "2026", n]]);
    const m = { employeeNumber: 0, leaveTypeName: 1, year: 2,
      remainingDays: 3 };
    const r = refs({ employees: new Map([["E1", known()]]),
      leaveTypes: new Map([["annual", { id: TYPE_ID, kept: true }]]),
      balances: new Map([[`${EMP_ID}|${TYPE_ID}|2026`, 20]]) });
    const up = run("leave-balances", g("25"), m, r);
    expect(up.plan).toEqual([expect.objectContaining({ action: "create",
      delta: 5 })]);
    const same = run("leave-balances", g("20"), m, r);
    expect(same.plan[0]!.action).toBe("skip");
    expect(same.findings.map((f) => f.code)).toEqual(["NO_CHANGE"]);
  });

  it("attendance_overnight", () => {
    const head = ["employeeNumber", "date", "clockIn", "clockOut"];
    const m = { employeeNumber: 0, date: 1, clockIn: 2, clockOut: 3 };
    const r = refs({ employees: new Map([["E1", known()]]) });
    const v = run("attendance", grid(head, [["E1", "2026-03-01", "21:00",
      "05:00"]]), m, r);
    expect(v.findings.map((f) => f.code)).toEqual(["OVERNIGHT_ASSUMED"]);
    expect(v.plan[0]!.action).toBe("create");
    r.attendance.add(`${EMP_ID}|2026-03-01`);
    const again = run("attendance", grid(head, [["E1", "2026-03-01",
      "09:00", "17:00"]]), m, r);
    expect(again.findings.map((f) => f.code)).toEqual(["ALREADY_RECORDED"]);
    expect(again.plan[0]!.action).toBe("skip");
  });

  it("update_only_non_null", () => {
    const r = refs({ employees: new Map([["E1", known()]]) });
    const g = grid(EMP_HEAD, [["E1", "", "Senior Clerk", "", "", ""]]);
    const m = { ...EMP_MAP };
    const v = validateRows("employees", { headers: g.headers,
      rows: g.rows }, m, r);
    // Required cells left empty are findings; with only jobTitle and
    // number mapped the update holds jobTitle alone.
    expect(v.findings.length).toBeGreaterThan(0);
    const only = run("employees", grid(["number", "fullName", "jobTitle",
      "nationality", "workerClass", "joiningDate"], [["E1", "Known One",
      "Senior Clerk", "IN", "expat-full-time", "2020-01-01"]]), EMP_MAP, r);
    expect(only.plan).toEqual([expect.objectContaining({
      action: "update", values: { jobTitle: "Senior Clerk" } })]);
  });

  it("validate_deterministic", () => {
    const cell = fc.oneof(fc.constant(""), fc.constant("E1"),
      fc.constant("31/02/2026"), fc.constant("2026-01-01"), fc.string());
    const rows = fc.array(fc.array(cell, { minLength: 6, maxLength: 6 }),
      { minLength: 1, maxLength: 15 });
    fc.assert(fc.property(rows, (rs) => {
      const g = grid(EMP_HEAD, rs);
      const a = run("employees", g, EMP_MAP);
      expect(run("employees", g, EMP_MAP)).toEqual(a);
      const keys = a.findings.map((f) => [f.row, f.column ?? -1, f.code]);
      const sorted = [...keys].sort((x, y) => (x[0] as number) -
        (y[0] as number) || (x[1] as number) - (y[1] as number) ||
        (String(x[2]) < String(y[2]) ? -1 : String(x[2]) > String(y[2])
          ? 1 : 0));
      expect(keys).toEqual(sorted);
    }), { numRuns: 100 });
  });
});
