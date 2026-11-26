import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { formatDecimal, parseDecimal } from "../src/talent/decimal";
import { kpiProgress, objectiveProgress } from "../src/talent/kpi-progress";

const inc = { baseline: "0", target: "200", direction: "increase" as const };

describe("kpiProgress (pure)", () => {
  it("kpi_increase", () => {
    expect(kpiProgress(inc, "50")).toBe(25);
    expect(kpiProgress(inc, "250")).toBe(100);
    expect(kpiProgress(inc, "-10")).toBe(0);
    expect(kpiProgress(inc, "199.99")).toBe(99);
  });
  it("kpi_decrease", () => {
    expect(kpiProgress({ baseline: "40", target: "10",
      direction: "decrease" }, "25")).toBe(50);
  });
  it("kpi_flat_target", () => {
    const flat = { baseline: "5", target: "5", direction: "increase" as const };
    expect(kpiProgress(flat, "5")).toBe(100);
    expect(kpiProgress(flat, "4.9999")).toBe(0);
  });
  it("kpi_null_current", () => {
    expect(kpiProgress(inc, null)).toBeNull();
  });
  it("decimal_examples", () => {
    expect(parseDecimal("12.5")).toBe(125000n);
    expect(formatDecimal(125000n)).toBe("12.5");
    expect(formatDecimal(-5000n)).toBe("-0.5");
    expect(formatDecimal(0n)).toBe("0");
  });
  it("kpi_property", () => {
    const dec = fc.tuple(fc.boolean(), fc.bigInt({ min: 0n,
      max: 10n ** 16n - 1n })).map(([neg, v]) =>
      formatDecimal(neg ? -v : v));
    fc.assert(fc.property(dec, dec, dec, fc.boolean(), (b, t, c, up) => {
      const p = kpiProgress({ baseline: b, target: t,
        direction: up ? "increase" : "decrease" }, c);
      expect(Number.isInteger(p) && p! >= 0 && p! <= 100).toBe(true);
      expect(formatDecimal(parseDecimal(c))).toBe(c);
    }));
  });
  it("objective_mean", () => {
    expect(objectiveProgress([{ status: "active", progress: 25 },
      { status: "active", progress: 50 }, { status: "active", progress: null },
      { status: "dropped", progress: 100 }])).toBe(37);
    expect(objectiveProgress([])).toBeNull();
  });
});
