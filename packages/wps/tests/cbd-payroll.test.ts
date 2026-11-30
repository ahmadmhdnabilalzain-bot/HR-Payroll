import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import {
  CBD_COLUMNS, bankLayouts, generateCbdPayroll, validateCbdPayroll,
  type CbdRow,
} from "../src";

/** The sample values in the bank's published column sheet. */
const SAMPLE: CbdRow = {
  empId: "ABJ0091", name: "Abdul Razak P.T", type: "E",
  salary: fils(626100n), variablePay: fils(100n),
  account: "AE520260000212059962501", routingCode: "302620122",
  molPersonId: "0000000481042", month: 7, year: 2018,
  from: "2018-07-01", to: "2018-07-31", leaveDays: 0,
  molId: "10001076493056",
};

describe("CBD published column list", () => {
  it("has the 21 columns in the published order", () => {
    expect(CBD_COLUMNS).toHaveLength(21);
    expect(CBD_COLUMNS[0]).toBe("EmpId");
    expect(CBD_COLUMNS[6]).toBe("AGENT_BANK_RTN_CODE");
    expect(CBD_COLUMNS[20]).toBe("MOLID");
  });
  it("writes the documented sample row", () => {
    const t = generateCbdPayroll([SAMPLE]).split("\r\n");
    expect(t[0]).toBe(CBD_COLUMNS.join(","));
    expect(t[1]).toBe(
      "ABJ0091,Abdul Razak P.T,E,6261.00,1.00," +
      "AE520260000212059962501,302620122,0000000481042,07,2018," +
      "01/07/2018,31/07/2018,0,0.00,0.00,0.00,0.00,0.00,0.00,0.00," +
      "10001076493056");
  });
  it("round trips with no findings", () => {
    expect(validateCbdPayroll(generateCbdPayroll([SAMPLE]))).toEqual([]);
  });
  it("lets VariablePay and Leave stay blank", () => {
    const { variablePay: _v, leaveDays: _l, ...rest } = SAMPLE;
    const t = generateCbdPayroll([rest]);
    expect(validateCbdPayroll(t)).toEqual([]);
  });
  it("finds a changed heading and a bad type", () => {
    const t = generateCbdPayroll([SAMPLE]).replace("EmpId", "Id")
      .replace(",E,", ",X,");
    const cols = validateCbdPayroll(t).map((f) => f.column);
    expect(cols).toEqual(["header", "Employee_Type"]);
  });
  it("refuses variable pay above salary, commas, long ids", () => {
    expect(() => generateCbdPayroll([{ ...SAMPLE,
      variablePay: fils(700000n) }])).toThrow();
    expect(() => generateCbdPayroll([{ ...SAMPLE, name: "A,B" }]))
      .toThrow();
    expect(() => generateCbdPayroll([{ ...SAMPLE,
      empId: "X".repeat(21) }])).toThrow();
  });
  it("is registered once, labelled as our reading", () => {
    expect(bankLayouts).toHaveLength(1);
    expect(bankLayouts[0]!.labelEn).toBe(
      "as we read the bank's published specification");
    expect(bankLayouts[0]!.labelAr.length).toBeGreaterThan(5);
  });
});
