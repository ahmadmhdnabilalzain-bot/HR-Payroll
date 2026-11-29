import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  buildDemoCompany,
  CLAWBACK_BPS,
  commissionPlan,
  holdBackAll,
  holdBackFor,
  salesLines,
  splitByWeights,
} from "../src/index";

const c = buildDemoCompany();
const plan = commissionPlan(c);
const lines = salesLines(c);
const off = { bps: 0, paid: {}, released: new Set<string>(), cancelled: {} };
const on = { ...off, bps: 2000 };

describe("commission hold-back overlay", () => {
  it("the lines add up to each statement's booked sales and commission",
    () => {
      for (const st of plan.statements) {
        const mine = lines.filter((l) => l.employeeId === st.employeeId);
        expect(mine.reduce((n, l) => n + l.amount, 0n)).toBe(st.booked);
        expect(mine.reduce((n, l) => n + l.commission, 0n))
          .toBe(st.commission);
      }
    });

  it("a split is exact whatever the weights", () => {
    for (const t of [1n, 7n, 100n, 99999n]) {
      expect(splitByWeights(fils(t), [40n, 30n, 20n, 10n])
        .reduce((n, p) => n + p, 0n)).toBe(t);
    }
  });

  it("off: nothing is held and the statement is as it was", () => {
    for (const v of holdBackAll(c, off)) {
      expect(v.held).toBe(0n);
      expect(v.payableNow).toBe(v.payable);
    }
  });

  it("on at 20 percent: held plus payable now is the statement's figure",
    () => {
      for (const v of holdBackAll(c, on)) {
        expect(v.held + v.payableNow).toBe(v.payable);
        expect(v.held <= v.payable).toBe(true);
      }
      const some = holdBackAll(c, on).filter((v) => v.held > 0n);
      expect(some.length).toBeGreaterThan(0);
    });

  it("a recorded payment makes a line ready; a signed release frees it",
    () => {
      const st = plan.statements.find((s) => s.payable > 0n)!;
      const mine = lines.filter((l) => l.employeeId === st.employeeId);
      const l2 = mine[1]!;
      const before = holdBackFor(st, lines, on);
      expect(before.lines[1]!.state).toBe("held");
      const paid = holdBackFor(st, lines,
        { ...on, paid: { [l2.id]: "2026-10-26" } });
      expect(paid.lines[1]!.state).toBe("ready");
      const free = holdBackFor(st, lines, { ...on,
        paid: { [l2.id]: "2026-10-26" }, released: new Set([l2.id]) });
      expect(free.lines[1]!.state).toBe("released");
      expect(free.held < before.held || before.lines[1]!.heldShare === 0n)
        .toBe(true);
      expect(free.released).toBe(before.lines[1]!.heldShare);
      expect(free.held + free.payableNow).toBe(free.payable);
    });

  it("release needs a payment: a release alone does not free a line", () => {
    const st = plan.statements[0]!;
    const l = lines.filter((x) => x.employeeId === st.employeeId)[1]!;
    const v = holdBackFor(st, lines, { ...on, released: new Set([l.id]) });
    expect(v.lines[1]!.state).toBe("held");
  });

  it("a cancelled sale drops its held share and shows the clawback", () => {
    const st = plan.statements.find((s) => s.payable > 0n)!;
    const l = lines.filter((x) => x.employeeId === st.employeeId)[1]!;
    const v = holdBackFor(st, lines, { ...on,
      cancelled: { [l.id]: "2026-10-26" } });
    const row = v.lines[1]!;
    expect(row.state).toBe("cancelled");
    expect(row.held).toBe(0n);
    expect(row.clawback).toBe(
      (l.amount * CLAWBACK_BPS + 5000n) / 10000n);
    expect(row.fromHeld + row.carried).toBe(row.clawback);
  });

  it("the commission headline figures are untouched", () => {
    holdBackAll(c, on);
    const again = commissionPlan(c);
    expect(again.statements.map((s) => s.net))
      .toEqual(plan.statements.map((s) => s.net));
  });
});
