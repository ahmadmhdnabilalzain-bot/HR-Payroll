import fc from "fast-check";
import { fils, type Fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { diffPayslips, type SlipFacts } from "../src/corrections/diff";

const f = (n: number | bigint): Fils => fils(BigInt(n));

function slip(lines: [string, number][], id = "e1"): SlipFacts {
  const total = f(lines.reduce((n, [, a]) => n + a, 0));
  return { employeeId: id, employeeName: id,
    lines: lines.map(([code, a]) => ({ code, amount: f(a) })),
    gross: total, net: total, settlementTotal: null };
}

describe("diffPayslips", () => {
  it("a raised basic gives a line and gross delta", () => {
    const d = diffPayslips([slip([["basic", 400000], ["housing", 150000]])],
      [slip([["basic", 420000], ["housing", 150000]])]);
    expect(d.rows[0]!.lines).toEqual([{ code: "basic", before: 400000n,
      after: 420000n, delta: 20000n }]);
    expect(d.rows[0]!.after.gross - d.rows[0]!.before.gross).toBe(20000n);
  });
  it("a removed one-off is after null with a negative delta", () => {
    const d = diffPayslips([slip([["basic", 400000], ["bonus", 50000]])],
      [slip([["basic", 400000]])]);
    expect(d.rows[0]!.lines).toEqual([{ code: "bonus", before: 50000n,
      after: null, delta: -50000n }]);
  });
  it("an identical payslip is unchanged", () => {
    const d = diffPayslips([slip([["basic", 1]])], [slip([["basic", 1]])]);
    expect(d).toEqual({ rows: [], unchanged: ["e1"] });
  });
  it("the line deltas sum to the gross delta", () => {
    const lines = fc.array(fc.tuple(fc.constantFrom("basic", "housing",
      "bonus", "travel"), fc.integer({ min: 0, max: 9_999_999 })),
    { maxLength: 4 });
    fc.assert(fc.property(lines, lines, (a, b) => {
      const uniq = (x: [string, number][]) =>
        [...new Map(x).entries()] as [string, number][];
      const before = slip(uniq(a));
      const after = slip(uniq(b));
      const d = diffPayslips([before], [after]);
      const row = d.rows[0];
      if (row === undefined) return;
      const sum = row.lines.reduce((n, l) => n + l.delta, 0n);
      expect(sum).toBe(row.after.gross - row.before.gross);
    }));
  });
});
