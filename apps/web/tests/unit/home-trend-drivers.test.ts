import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildPayView } from "../../src/demo/data/pay";
import { driverRows } from "../../src/home/trendDrivers";

const sum = (xs: readonly { change: bigint }[]): bigint =>
  xs.reduce((n, x) => n + x.change, 0n);

describe("home trend drivers", () => {
  it("the named rows and Other changes add up to the headline", () => {
    fc.assert(fc.property(
      fc.array(fc.bigInt({ min: -9_000_000n, max: 9_000_000n }),
        { maxLength: 12 }),
      fc.bigInt({ min: -9_000_000n, max: 9_000_000n }),
      fc.integer({ min: 0, max: 5 }),
      (cs, change, limit) => {
        const rows = cs.map((c, i) => ({ employeeId: `e${i}`,
          change: c }));
        const { named, other } = driverRows(change, rows, limit);
        expect(named.length).toBeLessThanOrEqual(limit);
        expect(sum(named) + (other ?? 0n)).toBe(change);
      }));
  });

  it("no leftover row when the named people explain it all", () => {
    const rows = [{ employeeId: "a", change: -5n },
      { employeeId: "b", change: 2n }];
    expect(driverRows(-3n, rows, 3).other).toBeNull();
  });

  it("the demo's latest run reconciles to its change", () => {
    const last = buildPayView().runs.at(-1)!;
    const change = last.change ?? 0n;
    const { named, other } = driverRows(change, last.changes, 3);
    expect(sum(named) + (other ?? 0n)).toBe(change);
    expect(change).toBeLessThan(0n);
  });
});
