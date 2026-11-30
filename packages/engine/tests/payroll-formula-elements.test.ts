import { describe, expect, it } from "vitest";
import { fils } from "../src/money";
import {
  FORMULA_ELEMENTS_DEFAULT, formulaPolicyOf, withFormulaElements,
  type FormulaElementsContext,
} from "../src/payroll/formula-elements";
import { calculatePayslip } from "../src/payroll/payslip";
import { DEFAULT_PAYROLL_PACKS } from "../src/payroll/payslip";
import {
  computeMonth, monthFacts, type PaidMonth,
} from "../src/payformula";
import { element, MAX, row } from "./payformula-fixture";
import { fx } from "./payroll-fixture";

const defs = [
  element("BASIC", { standardField: "BASIC" }),
  element("SITE", { calc: "FORMULA", formula: "MIN(BASIC * 0.05, 120)",
    proration: "NONE" }),
  element("LUNCH", { kind: "DEDUCTION", proration: "NONE",
    consentOnFile: true }),
];
const rows = [row("BASIC", 10000), row("SITE", 0), row("LUNCH", 45)];
const ctx = (patch: Partial<FormulaElementsContext> = {}):
  FormulaElementsContext => ({ policy: "on", defs, rows, ...patch });
const slip = (i = fx()) => calculatePayslip(i, DEFAULT_PAYROLL_PACKS);

describe("formula pay elements policy", () => {
  it("is off by default", () => {
    expect(FORMULA_ELEMENTS_DEFAULT).toBe("off");
    expect(formulaPolicyOf([])).toBe("off");
    expect(formulaPolicyOf([{ value: "on" }, { value: "off" }]))
      .toBe("off");
    expect(formulaPolicyOf([{ value: "on" }])).toBe("on");
  });

  it("hands back the same input and the same payslip when off", () => {
    const input = fx();
    const off = withFormulaElements(input, ctx({ policy: "off" }));
    expect(off.input).toBe(input);
    expect(off.applied).toBe(false);
    expect(withFormulaElements(input, undefined).input).toBe(input);
    expect(slip(off.input)).toEqual(slip(input));
    expect(JSON.stringify(slip(off.input), (_, v) =>
      typeof v === "bigint" ? v.toString() : v))
      .toBe(JSON.stringify(slip(input), (_, v) =>
        typeof v === "bigint" ? v.toString() : v));
  });
});

describe("withFormulaElements when the policy is on", () => {
  it("adds earnings and deductions in the shapes payroll takes", () => {
    const input = fx();
    const out = withFormulaElements(input, ctx());
    expect(out.applied).toBe(true);
    expect(out.input.employee.allowances.at(-1)).toEqual(
      { code: "SITE", kind: "other", monthly: fils(12000n) });
    expect(out.input.deductions).toEqual([{ ref: "LUNCH", kind: "scheme",
      amount: fils(4500n), consentOnFile: true }]);
    expect(input.employee.allowances).toHaveLength(2);
    const before = slip(input).value;
    const after = slip(out.input).value;
    expect(after.gross - before.gross).toBe(12000n);
    expect(after.totalDeductions - before.totalDeductions).toBe(4500n);
  });

  it("leaves the payroll to refuse a deduction without consent", () => {
    const noConsent = [defs[0]!, defs[1]!,
      { ...defs[2]!, consentOnFile: false }];
    const out = withFormulaElements(fx(), ctx({ defs: noConsent }));
    expect(() => slip(out.input)).toThrow("written consent");
  });

  it("does not hand over the standard fields twice", () => {
    const out = withFormulaElements(fx(), ctx());
    expect(out.lines.map((l) => l.element.code)).toEqual(["SITE", "LUNCH"]);
  });

  it("refuses an element code that an allowance already uses", () => {
    const input = fx({ employee: { allowances: [
      { code: "SITE", kind: "other", monthly: fils(1n) }] } });
    expect(() => withFormulaElements(input, ctx()))
      .toThrow("FORMULA_ELEMENT_CODE_CLASH");
  });

  it("pays back-dated increases as retro lines and holds cuts", () => {
    const retro = element("RISE", { calc: "FIXED", proration: "NONE" });
    const paidFor = (m: number, aed: number): PaidMonth => {
      const facts = monthFacts({ joinDate: "2020-01-01",
        terminationDate: null }, { year: 2026, month: m },
      { unpaidLeaveDays: 0, attendance: [] });
      const r = computeMonth({ defs: [retro], rows: [row("RISE", aed)],
        oneOffs: [], facts, maxLength: MAX });
      return { facts, paid: new Map([["RISE", r.earnings[0]!.amount]]),
        quantities: new Map() };
    };
    const up = withFormulaElements(fx(), { policy: "on", defs: [retro],
      rows: [row("RISE", 600)], paidMonths: [paidFor(4, 500)] });
    expect(up.input.employee.allowances.at(-1)).toEqual({
      code: "RETRO-RISE-2026-04", kind: "other", monthly: fils(10000n) });
    const down = withFormulaElements(fx(), { policy: "on", defs: [retro],
      rows: [row("RISE", 400)], paidMonths: [paidFor(4, 500)] });
    expect(down.notes).toEqual([{ code: "RETRO_NOT_APPLIED",
      detail: { code: "RISE", month: "2026-04", amount: "-10000" } }]);
    expect(down.input.employee.allowances).toHaveLength(3);
  });

  it("passes the full-month rate when pay is cut by calendar days", () => {
    const cut = element("HARDSHIP");
    const out = withFormulaElements(fx({ employee: {
      joiningDate: "2026-06-16" } }), { policy: "on", defs: [cut],
    rows: [row("HARDSHIP", 300)] });
    expect(out.input.employee.allowances.at(-1)?.monthly).toBe(30000n);
    expect(out.lines[0]?.amount).toBe(15000n);
  });
});
