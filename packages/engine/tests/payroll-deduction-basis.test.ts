import { describe, expect, it } from "vitest";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  deductionByBasis,
  fils,
  takenFromText,
  type BasisFigures,
} from "../src";
import { fx } from "./payroll-fixture";

/** A worked example: basic 10,000.00, gross 15,000.00, net 14,000.00. */
const F: BasisFigures = { basic: fils(1000000n), gross: fils(1500000n),
  net: fils(1400000n) };
const pct = (basis: "basic" | "gross" | "net", bps: bigint) =>
  deductionByBasis({ kind: "violation", ref: "V1", basis, figures: F,
    rule: { type: "percent", bps } });

describe("deduction basis maths", () => {
  it("5% of basic, gross and net", () => {
    expect(pct("basic", 500n).amount).toBe(50000n);
    expect(pct("gross", 500n).amount).toBe(75000n);
    expect(pct("net", 500n).amount).toBe(70000n);
  });
  it("records the basis and the base used", () => {
    const r = pct("gross", 500n);
    expect(r.basis).toBe("gross");
    expect(r.base).toBe(1500000n);
    expect(r.takenFrom).toBe("Taken from: gross");
    expect(takenFromText("basic")).toBe("Taken from: basic");
    expect(r.trace.inputs["basis"]).toBe("gross");
    expect(r.trace.result).toBe("75000");
  });
  it("rounds a percentage down, never taking more", () => {
    const r = deductionByBasis({ kind: "loan", ref: "L", basis: "basic",
      figures: { ...F, basic: fils(1000001n) },
      rule: { type: "percent", bps: 3333n } });
    expect(r.amount).toBe(333300n);
  });
  it("a fixed amount ignores the basis but still records it", () => {
    const r = deductionByBasis({ kind: "damage", ref: "D", basis: "net",
      figures: F, rule: { type: "fixed", amount: fils(12345n) } });
    expect(r.amount).toBe(12345n);
    expect(r.takenFrom).toBe("Taken from: net");
  });
  it("refuses a percentage above 100% or a negative sum", () => {
    expect(() => pct("basic", 10001n)).toThrow();
    expect(() => deductionByBasis({ kind: "x", ref: "r", basis: "basic",
      figures: F, rule: { type: "fixed", amount: fils(-1n) } }))
      .toThrow();
  });
  it("is pure: the same input gives the same output", () => {
    expect(pct("net", 725n)).toEqual(pct("net", 725n));
  });
});

describe("the basis on the payslip line", () => {
  const run = (basis?: "basic" | "gross" | "net") => calculatePayslip(
    fx({ deductions: [{ ref: "V1", kind: "violation",
      amount: fils(20000n), consentOnFile: true,
      ...(basis === undefined ? {} : { basis }) }] }),
    DEFAULT_PAYROLL_PACKS);
  it("no basis: the payslip is exactly as before", () => {
    const a = run();
    expect(a.value.deductions.every((l) => !("takenFrom" in l))).toBe(true);
  });
  it("a basis is recorded on the line and changes no figure", () => {
    const plain = run().value;
    const set = run("basic").value;
    expect(set.net).toBe(plain.net);
    expect(set.totalDeductions).toBe(plain.totalDeductions);
    const line = set.deductions.find((l) => l.kind === "violation")!;
    expect(line.takenFrom).toBe("basic");
    expect(run("basic").trace.find((l) => l.id === "ded.violation#V1")!
      .inputs["takenFrom"]).toBe("basic");
  });
  it("the Article 25 cap still binds a basis-sized request", () => {
    const big = deductionByBasis({ kind: "violation", ref: "V1",
      basis: "gross", figures: { basic: fils(1000000n),
        gross: fils(1500000n), net: fils(1400000n) },
      rule: { type: "percent", bps: 5000n } });
    const s = calculatePayslip(fx({ deductions: [{ ref: "V1",
      kind: "violation", amount: big.amount, consentOnFile: true,
      basis: "gross" }] }), DEFAULT_PAYROLL_PACKS).value;
    const taken = s.deductions.find((l) => l.kind === "violation")!.amount;
    expect(taken < big.amount).toBe(true);
    expect(s.deferred.length).toBe(1);
  });
});
