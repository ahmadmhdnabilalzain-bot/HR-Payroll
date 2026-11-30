import { describe, expect, it } from "vitest";
import {
  basicFromGross,
  dueMonths,
  elementForMonth,
  EngineError,
  fils,
  elementMonthsBetween,
  pct,
  type ElementRule,
  type ElementSpan,
} from "../src";

const span = (start: string, end: string | null = null): ElementSpan =>
  ({ start, end });
const at = (rule: ElementRule, s: ElementSpan, m: string, u = 0) =>
  elementForMonth("X", "X", rule, s, m, u);

describe("recurring earnings", () => {
  const q: ElementRule = { kind: "recurring", amount: fils(150000n),
    frequency: "quarterly" };

  it("pays every n months from its start, nothing in between", () => {
    expect(dueMonths(q, span("2026-02"), "2026-01", 12)).toEqual([
      "2026-02", "2026-05", "2026-08", "2026-11"]);
    expect(at(q, span("2026-02"), "2026-03").why).toBe("not-this-month");
    expect(at(q, span("2026-02"), "2026-05").amount).toBe(150000n);
  });

  it("knows each frequency, across a year end", () => {
    const of = (frequency: "half-yearly" | "yearly" | "biennial") =>
      dueMonths({ ...q, frequency }, span("2026-11"), "2026-11", 30);
    expect(of("half-yearly")).toEqual(["2026-11", "2027-05", "2027-11",
      "2028-05", "2028-11"]);
    expect(of("yearly")).toEqual(["2026-11", "2027-11", "2028-11"]);
    expect(of("biennial")).toEqual(["2026-11", "2028-11"]);
  });

  it("stops before its start and after its end", () => {
    expect(at(q, span("2026-05", "2026-08"), "2026-02").why)
      .toBe("before-start");
    expect(at(q, span("2026-05", "2026-08"), "2026-11").why)
      .toBe("after-end");
    expect(at(q, span("2026-05", "2026-08"), "2026-08").due).toBe(true);
  });

  it("refuses a bad month, a reversed span or a zero amount", () => {
    expect(() => at(q, span("2026-13"), "2026-01"))
      .toThrow(EngineError);
    expect(() => at(q, span("2026-05", "2026-01"), "2026-05"))
      .toThrow("end is before start");
    expect(() => at({ ...q, amount: fils(0n) }, span("2026-01"),
      "2026-01")).toThrow("amount must be above 0");
  });

  it("counts months", () => {
    expect(elementMonthsBetween("2026-11", "2027-02")).toBe(3);
    expect(elementMonthsBetween("2027-02", "2026-11")).toBe(-3);
  });
});

describe("unit-based earnings", () => {
  const u: ElementRule = { kind: "unit", rate: fils(12345n),
    unit: "visit" };

  it("is units times the rate, rounded half up once", () => {
    // 123.45 x 2.5 = 308.625, half up to 308.63
    const r = at(u, span("2026-01"), "2026-03", 250);
    expect(r.amount).toBe(30863n);
    expect(r.steps.at(-1)?.amount).toBe(30863n);
  });

  it("pays nothing with no units, and refuses part hundredths", () => {
    expect(at(u, span("2026-01"), "2026-03").why).toBe("no-units");
    expect(() => at(u, span("2026-01"), "2026-03", 1.5))
      .toThrow("hundredths");
  });
});

describe("air-travel allowance", () => {
  const t: ElementRule = { kind: "air-ticket", ticketValue: fils(100000n),
    every: "yearly", mode: "spread" };

  it("spread: twelve parts that add up to the ticket exactly", () => {
    const months = Array.from({ length: 12 }, (_, i) =>
      `2026-${String(i + 1).padStart(2, "0")}`);
    const parts = months.map((m) => at(t, span("2026-01"), m).amount);
    expect(parts[0]).toBe(8333n);
    expect(parts[11]).toBe(8337n);
    expect(parts.reduce((a, b) => a + b, 0n)).toBe(100000n);
    // The next cycle starts again.
    expect(at(t, span("2026-01"), "2027-01").amount).toBe(8333n);
  });

  it("biennial spread: 24 parts", () => {
    const b: ElementRule = { ...t, every: "biennial" };
    let sum = 0n;
    for (let i = 0; i < 24; i++) {
      const k = 2026 * 12 + i;
      sum += at(b, span("2026-01"),
        `${Math.floor(k / 12)}-${String(k % 12 + 1).padStart(2, "0")}`)
        .amount;
    }
    expect(sum).toBe(100000n);
  });

  it("in its month: the whole value, once a cycle", () => {
    const m: ElementRule = { ...t, every: "biennial", mode: "in-month" };
    expect(dueMonths(m, span("2026-07"), "2026-01", 48)).toEqual([
      "2026-07", "2028-07"]);
    expect(at(m, span("2026-07"), "2028-07").amount).toBe(100000n);
  });
});

describe("basic from gross", () => {
  const parts = [{ code: "basic", label: "Basic", bps: 6000 },
    { code: "housing", label: "Housing", bps: 2500 },
    { code: "transport", label: "Transport", bps: 1500 }];

  it("splits the gross and the parts add up to it", () => {
    const r = basicFromGross(fils(1234567n), parts);
    expect(r.lines.map((l) => l.amount)).toEqual([740740n, 308642n,
      185185n]);
    expect(r.lines.reduce((a, l) => a + l.amount, 0n)).toBe(1234567n);
    expect(r.steps[0]?.amount).toBe(1234567n);
  });

  it("refuses a split that is not 100%, or has one part", () => {
    expect(() => basicFromGross(fils(100n), [parts[0]!, { ...parts[1]!,
      bps: 3000 }])).toThrow("100.00%");
    expect(() => basicFromGross(fils(100n), [{ ...parts[0]!,
      bps: 10000 }])).toThrow("at least one other part");
  });

  it("as an element, is due every month in its span", () => {
    const r = at({ kind: "basic-from-gross", gross: fils(1000000n),
      parts }, span("2026-11"), "2026-12");
    expect(r.why).toBe("split");
    expect(r.lines[0]?.amount).toBe(600000n);
  });

  it("writes percentages with two decimals", () => {
    expect(pct(6000)).toBe("60.00%");
    expect(pct(1525)).toBe("15.25%");
  });
});
