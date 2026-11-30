import { describe, expect, it } from "vitest";
import {
  bandOf,
  bpFromText,
  budgetLines,
  DEFAULT_TABLE,
  incrementOf,
  newBasicOf,
  percentText,
  seedPool,
  whyBadTable,
  withinBand,
} from "../../src/talentx/payprop/model";

describe("pay proposal rules", () => {
  it("works the increase in whole fils, half up", () => {
    expect(incrementOf(1_000_000n, 400)).toBe(40_000n);
    expect(newBasicOf(1_000_000n, 400)).toBe(1_040_000n);
    // 12,345.67 AED at 3.33%: 4111110.. half up to the fils
    expect(incrementOf(1_234_567n, 333)).toBe(41_111n);
    expect(incrementOf(5n, 5000)).toBe(3n);
    expect(incrementOf(1_000_000n, 0)).toBe(0n);
  });

  it("reads and writes percent as basis points", () => {
    expect(bpFromText("4")).toBe(400);
    expect(bpFromText("4.5")).toBe(450);
    expect(bpFromText("4.25")).toBe(425);
    expect(bpFromText("51")).toBeNull();
    expect(bpFromText("-1")).toBeNull();
    expect(bpFromText("abc")).toBeNull();
    expect(percentText(450)).toBe("4.50%");
  });

  it("holds a proposal inside the band", () => {
    const b = bandOf(DEFAULT_TABLE, 4)!;
    expect(withinBand(b, b.defaultBp)).toBe(true);
    expect(withinBand(b, b.maxBp + 1)).toBe(false);
    expect(bandOf(DEFAULT_TABLE, 9)).toBeNull();
  });

  it("checks a table", () => {
    expect(whyBadTable(DEFAULT_TABLE)).toBeNull();
    expect(whyBadTable(DEFAULT_TABLE.slice(1))).toBe("count");
    const bad = DEFAULT_TABLE.map((b) => b.rating === 3
      ? { ...b, defaultBp: 999 } : b);
    expect(whyBadTable(bad)).toBe("order");
    const huge = DEFAULT_TABLE.map((b) => b.rating === 5
      ? { ...b, maxBp: 9000 } : b);
    expect(whyBadTable(huge)).toBe("range");
  });

  it("counts the pool in the order prepared and flags the overflow", () => {
    const lines = budgetLines([
      { key: "b", seq: 2, increment: 60n },
      { key: "a", seq: 1, increment: 50n },
      { key: "c", seq: 3, increment: 10n }], 100n);
    expect(lines.map((l) => l.key)).toEqual(["a", "b", "c"]);
    expect(lines.map((l) => l.running)).toEqual([50n, 110n, 120n]);
    expect(lines.map((l) => l.over)).toEqual([false, true, true]);
  });

  it("starts the pool at 3.5% of the basics", () => {
    expect(seedPool([1_000_000n, 1_000_000n])).toBe(70_000n);
  });
});
