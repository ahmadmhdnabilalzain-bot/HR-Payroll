import { describe, expect, it } from "vitest";
import { EngineError } from "../src/errors";
import {
  computeMonth, monthFacts, type Employment, type MonthFacts,
  type AttendanceDay,
} from "../src/payformula";
import { fils } from "../src/money";
import {
  element, MAX, october, pay, payRows, roundDiv, row, standard,
} from "./payformula-fixture";

const full: Employment = { joinDate: "2024-01-01", terminationDate: null };
const month = (e: Employment, unpaid = 0,
  attendance: AttendanceDay[] = []): MonthFacts =>
  monthFacts(e, { year: 2026, month: 10 }, { unpaidLeaveDays: unpaid,
    attendance });
const run = (defs = standard, rows = payRows, facts = month(full),
  oneOffs: Parameters<typeof computeMonth>[0]["oneOffs"] = []) =>
  computeMonth({ defs, rows, oneOffs, facts, maxLength: MAX });
const amountOf = (r: ReturnType<typeof run>, code: string) =>
  r.earnings.find((l) => l.element.code === code)?.amount;

const monthly = BigInt(Math.round(
  Object.values(pay).reduce((t, v) => t + v, 0) * 100));

describe("computeMonth pays the fixed fields as the payroll always did", () => {
  const cases = [
    { name: "full month", e: full, unpaid: 0, gone: 0n, away: 0n },
    { name: "joiner", e: { joinDate: "2026-10-10", terminationDate: null },
      unpaid: 0, gone: roundDiv(monthly * 9n, 31n), away: 0n },
    { name: "leaver with unpaid leave",
      e: { joinDate: "2024-01-01", terminationDate: "2026-10-20" },
      unpaid: 3, gone: roundDiv(monthly * 11n, 31n),
      away: roundDiv(monthly * 3n, 31n) },
  ];
  for (const c of cases) {
    it(c.name, () => {
      const result = run(standard, payRows, month(c.e, c.unpaid));
      const total = result.earnings.reduce((t, l) => t + l.amount, 0n);
      expect(total).toBe(monthly - c.gone - c.away);
      expect(result.earnings.map((l) => l.element.code)).toEqual(
        ["BASIC", "HOUSING", "TRANSPORT", "OTHER"]);
      if (c.gone === 0n && c.away === 0n) {
        expect(result.earnings.map((l) => l.amount))
          .toEqual([317000n, 133500n, 41500n, 13333n]);
      }
    });
  }

  it("pays a mid-month change by part of the month", () => {
    const changed = [row("BASIC", 3000, "2020-01-01", "2026-10-14"),
      row("BASIC", 4000, "2026-10-15"), ...payRows.slice(1)];
    const result = run(standard, changed);
    // (3000 - 4000) / 31 x 14 days = -451.61
    expect(result.prorata[0]?.amount).toBe(-45161n);
    expect(result.prorata[0]?.segments[1]).toEqual({ from: "2026-10-15",
      to: "2026-10-31", monthly: fils(588333n) });
    const basic = result.earnings.find((l) => l.element.code === "BASIC");
    expect(basic?.amount).toBe(354839n);
    expect(basic?.monthlyAmount).toBe(400000n);
  });
});

describe("element calculations", () => {
  it("works out percentages and formulas from other elements", () => {
    const defs = [...standard,
      element("SITE", { calc: "PERCENT", percentBps: 1000n,
        baseCodes: ["BASIC"] }),
      element("FOOD", { calc: "FORMULA", formula: "MIN(BASIC * 0.05, 120)",
        proration: "NONE" })];
    const result = run(defs, [...payRows, row("SITE", 0), row("FOOD", 0)]);
    expect(amountOf(result, "SITE")).toBe(31700n);
    expect(amountOf(result, "FOOD")).toBe(12000n);
  });

  it("pays a daily rate for each paid day at the rate of that day", () => {
    const wage = element("DAILY", { calc: "DAYS_RATE",
      quantitySource: "PAID_DAYS" });
    const rows = [row("DAILY", 100, "2020-01-01", "2026-10-15"),
      row("DAILY", 120, "2026-10-16")];
    const line = run([wage], rows, month(full, 0, october())).earnings[0];
    // 13 paid days to the 15th at 100, 14 after at 120.
    expect(line?.quantityX100).toBe(2700n);
    expect(line?.amount).toBe(298000n);
    expect(line?.rate).toBe(12000n);
  });

  it("pays hours worked at the hourly rate, rounded once", () => {
    const wage = element("HOURLY", { calc: "HOURS_RATE",
      quantitySource: "HOURS_WORKED" });
    const att = october().map((d) => ({ ...d, hoursX100: 750n }));
    const line = run([wage], [row("HOURLY", 12.5)],
      month(full, 0, att)).earnings[0];
    expect(line?.quantityX100).toBe(27n * 750n);
    expect(line?.amount).toBe(253125n);
  });

  it("pays a full-month-only element only for a whole month", () => {
    const defs = [element("BONUS", { proration: "FULL_MONTH_ONLY" }),
      element("AWARD", { recurrence: "ONE_OFF" })];
    const joiner = month({ joinDate: "2026-10-05", terminationDate: null });
    const result = run(defs, [row("BONUS", 200)], joiner, [
      { entryId: "x", elementId: "AWARD", amount: fils(75000n),
        quantity: null }]);
    expect(amountOf(result, "BONUS")).toBe(0n);
    expect(amountOf(result, "AWARD")).toBe(75000n);
    expect(amountOf(run(defs, [row("BONUS", 200)]), "BONUS")).toBe(20000n);
  });

  it("keeps deduction elements and employer costs apart", () => {
    const defs = [...standard, element("ACCOM", { kind: "DEDUCTION" }),
      element("INS", { employerCost: true })];
    const r = run(defs, [...payRows, row("ACCOM", 300), row("INS", 50)]);
    expect(r.deductions.map((l) => [l.element.code, l.amount]))
      .toEqual([["ACCOM", 30000n]]);
    expect(r.employerCosts.map((l) => l.element.code)).toEqual(["INS"]);
    expect(r.earnings).toHaveLength(4);
  });

  it("refuses an element whose formula refers back to itself", () => {
    const defs = [element("A", { calc: "FORMULA", formula: "B + 1" }),
      element("B", { calc: "FORMULA", formula: "A + 1" })];
    const go = () => run(defs, [row("A", 0), row("B", 0)]);
    expect(go).toThrow(EngineError);
    expect(go).toThrow("ELEMENT_CIRCULAR");
  });

  it("gives the rounding of a group to its largest element", () => {
    const r = run(standard, payRows, month(
      { joinDate: "2026-10-10", terminationDate: null }));
    const sum = r.earnings.reduce((t, l) => t + l.amount, 0n);
    expect(sum).toBe(monthly - roundDiv(monthly * 9n, 31n));
  });

  it("pays periods of a month so that they add up to the month", () => {
    const defs = [element("BASIC")];
    const rows = [row("BASIC", 3170)];
    const at = (to: string, days: number) => ({ ...month(full), to,
      daysEmployed: days });
    const first = computeMonth({ defs, rows, oneOffs: [], maxLength: MAX,
      facts: at("2026-10-15", 15),
      reconcile: { cumulative: at("2026-10-15", 15), previous: null } });
    const second = computeMonth({ defs, rows, oneOffs: [], maxLength: MAX,
      facts: month(full), reconcile: { cumulative: month(full),
        previous: at("2026-10-15", 15) } });
    const total = (first.earnings[0]?.amount ?? 0n) +
      (second.earnings[0]?.amount ?? 0n);
    expect(first.earnings[0]?.amount).toBe(roundDiv(317000n * 15n, 31n));
    expect(total).toBe(317000n);
  });

  it("refuses a one-off entry for an element that is gone", () => {
    expect(() => run([], [], month(full), [{ entryId: "z",
      elementId: "NONE", amount: fils(1n), quantity: null }]))
      .toThrow("ONE_OFF_ELEMENT_MISSING");
  });
});
