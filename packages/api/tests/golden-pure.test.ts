import { describe, expect, it } from "vitest";
import { computePayRun } from "../src/payroll/compute";
import { demo, demoSnapshot } from "./helpers/demo-run";

/**
 * The API's computation on the demo company's stored records, person
 * by person against the demo's own payslips (matching totals alone can
 * hide offsetting errors). No database: the pure half of the golden
 * fixture (the database half is golden-db.integration.test.ts).
 */
const out = computePayRun(demoSnapshot());
const byId = new Map(out.payslips.map((p) => [p.employeeId, p]));

describe("golden (pure): the API run against the demo, per person", () => {
  it("has no problems and one payslip per person", () => {
    expect(out.problems).toEqual([]);
    expect(out.payslips).toHaveLength(demo.payRun.payslips.length);
  });

  it.each(demo.payRun.payslips.map((d) => [d.employeeId.slice(-4), d]))(
    "person %s: gross, net and deductions equal the demo's", (_n, d) => {
      const p = byId.get(d.employeeId)!;
      expect(p.gross).toBe(d.payslip.gross);
      expect(p.salaryNet).toBe(d.payslip.net);
      expect(p.totalDeductions).toBe(d.payslip.totalDeductions);
      expect(p.held !== null).toBe(!d.sif.included);
    });

  it("equals the demo's headline totals", () => {
    const net = out.payslips.reduce((n, p) => n + p.salaryNet, 0n);
    const held = out.payslips.filter((p) => p.held !== null)
      .reduce((n, p) => n + p.salaryNet, 0n);
    expect(out.gross).toBe(demo.payRun.totals.gross);
    expect(net).toBe(demo.payRun.totals.net);
    expect(held).toBe(demo.payRun.totals.heldNet);
    expect(net - held).toBe(90843094n);
  });

  it("is deterministic: the same records give the same run", () => {
    const again = computePayRun(demoSnapshot());
    expect(JSON.stringify(again, (_k, v) =>
      typeof v === "bigint" ? v.toString() : v))
      .toBe(JSON.stringify(out, (_k, v) =>
        typeof v === "bigint" ? v.toString() : v));
  });

  it("settles the leaver: gratuity equals the demo's, leave pay gaps", () => {
    const d = demo.payRun.settlements[0]!;
    const s = byId.get(d.employeeId)!.settlement!;
    if (s.status !== "computed") throw new Error("refused");
    expect(s.gratuity).toBe(d.result.gratuity);
    // The demo counts 18.71 unused days; the engine takes whole days
    // (19 entered), so leave pay differs by the fraction of a day.
    expect(s.leavePay - d.result.leavePay).toBe(27581n);
    expect(s.total).toBe(19197808n);
  });
});
