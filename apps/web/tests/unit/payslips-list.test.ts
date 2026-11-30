import { pastMonthSlips } from "@payroll/demo-data";
import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { tenantCompany } from "../../src/tenant/company";

/**
 * The payslips list is not empty: every person in the October run, and
 * every person paid in the months before it, has a payslip that opens
 * line by line. The headline figures are the ones the story starts with.
 */
const d = buildDemoSource().at({});
const c = tenantCompany();
const people = d.people.people();
const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
  .map((m) => `2026-${String(m).padStart(2, "0")}`);

describe("the October run's payslips", () => {
  it("lists all 31 people and each opens with a basic and a net line",
    () => {
      expect(people).toHaveLength(31);
      for (const p of people) {
        const s = d.people.payslip(p.id);
        expect(s, p.id).not.toBeNull();
        expect(s!.lines.some((l) => l.group === "earning" &&
          (l.code === "basic" || l.kind === "basic")), p.id).toBe(true);
        expect(s!.netFils, p.id).toBeGreaterThan(0n);
        expect(s!.netTraceId).toBe("pay.net");
        expect(s!.month).toBe("2026-10");
      }
    });

  it("shows the held person and the leaver with their state", () => {
    const held = people.filter((p) => d.people.payslip(p.id)!.held !== null);
    expect(held.map((p) => p.id)).toEqual(["emp-023"]);
    expect(d.people.payslip("emp-023")!.netFils).toBe(2530000n);
    const left = people.filter((p) => p.leftOn !== null);
    expect(left.map((p) => [p.id, p.leftOn])).toEqual(
      [["emp-014", "2026-10-15"]]);
    expect(d.people.payslip("emp-014")).not.toBeNull();
  });
});

describe("the earlier months' payslips", () => {
  it.each(MONTHS)("%s: 30 payslips, each with a basic and a net line",
    (month) => {
      const rows = people.map((p) => d.people.pastPayslip(p.id, month))
        .filter((x) => x !== null);
      expect(rows).toHaveLength(30);
      for (const s of rows) {
        expect(s.month).toBe(month);
        expect(s.lines.some((l) => l.group === "earning" &&
          (l.code === "basic" || l.kind === "basic")), s.employeeId)
          .toBe(true);
        expect(s.netFils).toBeGreaterThan(0n);
        expect(s.grossFils - s.deductionsFils).toBe(s.netFils);
      }
    });

  it("each month's payslips add up to the pay run's totals", () => {
    const view = buildPayView();
    for (const r of view.runs.filter((x) => x.paid)) {
      const m = Number(r.key.slice(5));
      const sum = people.reduce((n, p) => n +
        (d.people.pastPayslip(p.id, r.key)?.netFils ?? 0n), 0n);
      expect(sum, r.key).toBe(r.net);
      expect(pastMonthSlips(c, m)).toHaveLength(r.headcount);
    }
  });

  it("the run list has June to October, and October lists 31", () => {
    const runs = buildPayView().runs;
    expect(runs.map((r) => r.key)).toEqual(
      ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10"]);
    expect(runs.map((r) => r.slips.length)).toEqual([30, 30, 30, 30, 31]);
    expect(runs.map((r) => r.paid)).toEqual([true, true, true, true, false]);
  });

  it("explains every line of a past payslip", () => {
    const s = d.people.pastPayslip("emp-001", "2026-09")!;
    for (const l of s.lines) {
      expect(d.people.explain(s.id, l.traceId, l.engineLabel, "en")
        .steps.length, l.traceId).toBeGreaterThan(0);
    }
    expect(d.people.explain(s.id, s.netTraceId, "Net pay", "en"))
      .toBeTruthy();
  });

  it("has no payslip for a month outside January to September", () => {
    expect(d.people.pastPayslip("emp-001", "2026-10")).toBeNull();
    expect(d.people.pastPayslip("emp-001", "2026-13")).toBeNull();
    expect(d.people.pastPayslip("emp-001", "october")).toBeNull();
  });
});

describe("the headline figures do not move", () => {
  it("net, gross, file, held, October against September", () => {
    const h = d.headline();
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(String(h.heldNetFils)).toBe("2530000");
    const runs = buildPayView().runs;
    const oct = runs.at(-1)!;
    expect(oct.change).toBe(-1966906n);
  });
});
