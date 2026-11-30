import { describe, expect, it } from "vitest";
import { computePayRun } from "../src/payroll/compute";
import { unusedLeaveAtExit } from "@payroll/demo-data/settlement";
import { demo, demoSnapshot, unusedLeaveOfDemo } from "./helpers/demo-run";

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

  it("settles the leaver to the fil: gratuity, leave pay and total", () => {
    const d = demo.payRun.settlements[0]!;
    const s = byId.get(d.employeeId)!.settlement!;
    if (s.status !== "computed") throw new Error("refused");
    expect(s.gratuity).toBe(d.result.gratuity);
    // One rule (LEDGER 24bg): the exact share of a day, rounded once
    // in fils, as the demo does.
    expect(s.leavePay).toBe(d.result.leavePay);
    expect(s.total).toBe(d.result.total);
    expect(s.total).toBe(19170227n);
    // The derivation is on the payslip, before the pay line.
    const ids = s.trace.map((l) => l.id);
    expect(ids.indexOf("leave.accrued")).toBe(ids.indexOf("leave.pay") - 1);
    expect(s.trace.find((l) => l.id === "leave.accrued")!.result)
      .toBe("6960/372 days");
  });

  it("an entry that differs from the records is refused by name (24bj 3)",
    () => {
      const snap = demoSnapshot();
      const l = demo.payRun.settlements[0]!.employeeId;
      snap.entries = snap.entries.map((x) => x.employeeId === l
        ? { ...x, unusedLeaveDays: 19 } : x);
      const o = computePayRun(snap);
      expect(o.payslips.find((p) => p.employeeId === l)).toBeUndefined();
      expect(o.uncomputed).toContainEqual({ employeeId: l,
        code: "VALIDATION_FAILED",
        missing: ["unusedLeaveDays:differsFromRecords"] });
    });

  it("an entry is used only where the records give nothing", () => {
    const snap = demoSnapshot();
    const l = demo.payRun.settlements[0]!.employeeId;
    snap.entries = snap.entries.map((x) => x.employeeId === l
      ? { ...x, unusedLeaveDays: 19 } : x);
    snap.employees = snap.employees.map((e) => e.employeeId === l
      ? { ...e, inputs: { ...e.inputs!, unusedLeave: null } } : e);
    const s = computePayRun(snap).payslips.find((p) =>
      p.employeeId === l)!.settlement!;
    if (s.status !== "computed") throw new Error("refused");
    expect(s.leavePay).toBe(1805000n);
    expect(s.trace.some((t) => t.id === "leave.accrued")).toBe(false);
  });

  it("the engine's accrual equals the demo's for every leaver case",
    () => {
      for (const e of demo.employees) {
        if (e.leavingDate === null) continue;
        const u = unusedLeaveOfDemo(e)!;
        const mine = unusedLeaveAtExit(e, demo.leaveRequests, 30);
        expect(BigInt(u.num) * mine.den).toBe(mine.num * BigInt(u.den));
      }
    });
});
