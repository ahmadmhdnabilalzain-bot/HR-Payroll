import { describe, expect, it } from "vitest";
import { axisTicks, compactNumber } from "../../src/ui/templates/ChartKit";
import { compact } from "../../src/ui/templates/Chart";
import { compactCount } from "../../src/insights/Bars";

describe("chart kit: short numbers (INS-11)", () => {
  it("keeps one decimal under 10k so close bars stay apart", () => {
    expect(compactNumber(1900)).toBe("1.9k");
    expect(compactNumber(2143)).toBe("2.1k");
    expect(compactNumber(2800)).toBe("2.8k");
    expect(compactNumber(2000)).toBe("2k");
    expect(compactNumber(9960)).toBe("10k");
  });
  it("is whole thousands from 10k and millions with one decimal", () => {
    expect(compactNumber(12400)).toBe("12k");
    expect(compactNumber(953441)).toBe("953k");
    expect(compactNumber(1_200_000)).toBe("1.2m");
    expect(compactNumber(999_700)).toBe("1m");
    expect(compactNumber(820)).toBe("820");
    expect(compactNumber(0)).toBe("0");
  });
  it("uses a real minus", () => {
    expect(compactNumber(-22000)).toBe("−22k");
  });
  it("is the one rule for counts and for amounts in fils", () => {
    expect(compactCount(2143)).toBe("2.1k");
    expect(compact(214300n)).toBe("2.1k");
    expect(compact(95_344_167n)).toBe("953k");
  });
  it("axis ticks start at zero and cover the largest value", () => {
    const t = axisTicks(2800);
    expect(t[0]).toBe(0);
    expect(t.at(-1)!).toBeGreaterThanOrEqual(2800);
  });
});
