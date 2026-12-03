import { describe, expect, it } from "vitest";
import { divHalfUp, formatFils } from "../../src/lib/money";

describe("formatFils", () => {
  it("formats fils as dirhams with two decimals", () => {
    expect(formatFils("1516667")).toBe("15,166.67");
    expect(formatFils("0")).toBe("0.00");
    expect(formatFils("5")).toBe("0.05");
    expect(formatFils(100000000n)).toBe("1,000,000.00");
    expect(formatFils("-6250")).toBe("-62.50");
  });
});

describe("divHalfUp", () => {
  it("rounds halves up", () => {
    expect(divHalfUp(5n, 2n)).toBe(3n);
    expect(divHalfUp(4n, 3n)).toBe(1n);
    expect(divHalfUp(5n, 3n)).toBe(2n);
  });
  it("refuses a zero divisor and negatives", () => {
    expect(() => divHalfUp(1n, 0n)).toThrow(RangeError);
    expect(() => divHalfUp(-1n, 2n)).toThrow(RangeError);
  });
});
