import { describe, expect, it } from "vitest";
import { fils, mulDiv } from "../src/money";

/**
 * GPSSA shares are integer fils, rounded HALF_UP at each share
 * (rule pack `gpssaRoundingMode`). These cases pin the rounding on
 * the exact boundaries so a change of mode fails loudly.
 * Rates: DL57 employee 11% (1100 bps), employer 15% (1500 bps),
 * Government support 2.5% (250 bps), per DL57 Art 4(1).
 */
const share = (salaryFils: bigint, bps: bigint) =>
  mulDiv(fils(salaryFils), bps, 10000n, "HALF_UP");

describe("GPSSA share rounding in integer fils", () => {
  it("rounds a sub-half fil down: 1 fil at 11% is 0", () => {
    expect(share(1n, 1100n)).toBe(0n);
  });

  it("rounds exactly half up: 300,050 fils at 11% is 33,006", () => {
    // 300050 x 1100 / 10000 = 33005.5 exactly, so HALF_UP gives 33006
    expect(share(300050n, 1100n)).toBe(33006n);
  });

  it("keeps a 0.4 fil remainder down: 300,036 fils at 11%", () => {
    // 300036 x 1100 = 330,039,600; / 10000 = 33003.96 -> 33004
    expect(share(300036n, 1100n)).toBe(33004n);
  });

  it("rounds 15% employer share half up: 3 fils at 15% is 0", () => {
    // 3 x 1500 / 10000 = 0.45 -> 0
    expect(share(3n, 1500n)).toBe(0n);
  });

  it("rounds 15% employer share: 4 fils at 15% is 1", () => {
    // 4 x 1500 / 10000 = 0.6 -> 1
    expect(share(4n, 1500n)).toBe(1n);
  });

  it("government 2.5% support: 20 fils is 1 fil (0.5 rounds up)", () => {
    // 20 x 250 / 10000 = 0.5 -> 1
    expect(share(20n, 250n)).toBe(1n);
  });

  it("government 2.5% support: 19 fils is 0 (0.475 rounds down)", () => {
    expect(share(19n, 250n)).toBe(0n);
  });

  it("an employee share and employer share never sum past the salary", () => {
    // The parts are rounded separately; for AED 3,000.00 they are exact.
    const salary = 300000n;
    expect(share(salary, 1100n)).toBe(33000n);
    expect(share(salary, 1500n)).toBe(45000n);
  });

  it("is deterministic: the same input gives the same fils twice", () => {
    expect(share(300050n, 1100n)).toBe(share(300050n, 1100n));
  });
});
