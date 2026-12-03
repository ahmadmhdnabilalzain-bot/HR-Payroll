import { describe, expect, it } from "vitest";
import { sample, traceLine } from "../../src/lib/sample";
import { upliftFactor, workingFor } from "../../src/lib/working";

const earnings = sample.payslip.earnings;

describe("workingFor reproduces the engine's results", () => {
  for (const e of earnings) {
    it(e.traceId, () => {
      const line = traceLine(e.traceId);
      expect(workingFor(line).computed).toBe(BigInt(line.result));
      expect(line.result).toBe(e.amount);
    });
  }

  it("gross pay is the sum of the earnings lines", () => {
    const line = traceLine("earn.gross");
    const w = workingFor(line, earnings.map((e) => BigInt(e.amount)));
    expect(w.computed).toBe(BigInt(sample.payslip.gross));
    expect(w.expression).toBe(
      "10,000.00 + 4,000.00 + 1,000.00 + 104.17 + 62.50",
    );
  });

  it("net pay is gross less deductions", () => {
    const w = workingFor(traceLine("pay.net"), [
      BigInt(sample.payslip.gross),
      BigInt(sample.payslip.totalDeductions),
    ]);
    expect(w.computed).toBe(BigInt(sample.payslip.net));
  });

  it("writes the overtime arithmetic with the real inputs", () => {
    expect(workingFor(traceLine("earn.overtime.normal")).expression).toBe(
      "10,000.00 × 120 × 1.25 ÷ (30 × 8 × 60)",
    );
  });

  it("throws for a line it has no working for", () => {
    expect(() => workingFor(traceLine("cap.base"))).toThrow();
  });
});

describe("upliftFactor", () => {
  it("turns basis points into a multiplier", () => {
    expect(upliftFactor(2500n)).toBe("1.25");
    expect(upliftFactor(5000n)).toBe("1.5");
    expect(upliftFactor(0n)).toBe("1");
  });
});
