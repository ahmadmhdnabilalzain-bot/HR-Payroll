import { describe, expect, it } from "vitest";
import { D } from "@/server/money";
import { computePayslip } from "../payslip-math";
import { computeMonth } from "./calc";
import { monthFacts } from "./facts";
import { assemblePayslip } from "./assemble";
import { element } from "./test-element";
import type { AssignmentRow, AttendanceDay } from "./types";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

const standard = [
  element("BASIC", { standardField: "BASIC", classification: "BASIC_PAY", sortOrder: 10 }),
  element("HOUSING", { standardField: "HOUSING", sortOrder: 20 }),
  element("TRANSPORT", { standardField: "TRANSPORT", sortOrder: 30 }),
  element("OTHER", { standardField: "OTHER", sortOrder: 40 }),
];

const row = (elementId: string, amount: number, from = "2020-01-01", to: string | null = null): AssignmentRow => ({
  elementId,
  amount: D(amount),
  quantity: null,
  from: day(from),
  to: to ? day(to) : null,
});

const pay = { BASIC: 3170, HOUSING: 1335, TRANSPORT: 415, OTHER: 133.33 };
const rows = Object.entries(pay).map(([code, amount]) => row(code, amount));

function month(
  employment: { joinDate: Date; terminationDate: Date | null },
  unpaidLeaveDays = 0,
  attendance: AttendanceDay[] = [],
) {
  return monthFacts(employment, { year: 2026, month: 10 }, { unpaidLeaveDays, attendance });
}

describe("computeMonth matches the fixed-field payroll to the fils", () => {
  const cases = [
    { name: "full month", employment: { joinDate: day("2024-01-01"), terminationDate: null }, unpaid: 0 },
    { name: "joiner", employment: { joinDate: day("2026-10-10"), terminationDate: null }, unpaid: 0 },
    {
      name: "leaver with unpaid leave",
      employment: { joinDate: day("2024-01-01"), terminationDate: day("2026-10-20") },
      unpaid: 3,
    },
  ];
  for (const c of cases) {
    it(c.name, () => {
      const facts = month(c.employment, c.unpaid);
      const result = computeMonth({ defs: standard, rows, oneOffs: [], facts });
      const legacy = computePayslip({
        basic: pay.BASIC,
        housing: pay.HOUSING,
        transport: pay.TRANSPORT,
        other: pay.OTHER,
        daysInMonth: 31,
        daysEmployed: facts.daysEmployed,
        unpaidLeaveDays: c.unpaid,
      });
      const draft = assemblePayslip({
        employeeId: "e",
        daysInMonth: 31,
        unpaidLeaveDays: c.unpaid,
        result,
        retro: [],
        extras: undefined,
      });
      expect(draft.grossPay.toFixed(2)).toBe(legacy.grossPay.toFixed(2));
      expect([draft.basic, draft.housing, draft.transport, draft.other].map((v) => v.toFixed(2))).toEqual([
        "3170.00",
        "1335.00",
        "415.00",
        "133.33",
      ]);
      expect(draft.elements.reduce((t, e) => t.plus(e.amount), D(0)).toFixed(2)).toBe(legacy.grossPay.toFixed(2));
    });
  }

  it("pays a mid-month change by part of the month, with the same rounding and label", () => {
    const changed = [
      row("BASIC", 3000, "2020-01-01", "2026-10-14"),
      row("BASIC", 4000, "2026-10-15"),
      ...rows.slice(1),
    ];
    const result = computeMonth({
      defs: standard,
      rows: changed,
      oneOffs: [],
      facts: month({ joinDate: day("2024-01-01"), terminationDate: null }),
    });
    // (3000 - 4000) / 31 x 14 days = -451.61
    expect(result.prorata[0].amount.toFixed(2)).toBe("-451.61");
    expect(result.prorata[0].label).toContain("15 Oct 2026 to 31 Oct 2026");
    const basic = result.earnings.find((l) => l.element.code === "BASIC");
    expect(basic?.amount.toFixed(2)).toBe("3548.39");
    expect(basic?.monthlyAmount?.toFixed(2)).toBe("4000.00");
  });
});

describe("element calculations", () => {
  const full = { joinDate: day("2024-01-01"), terminationDate: null };

  it("works out percentages and formulas from other elements", () => {
    const defs = [
      ...standard,
      element("SITE", { calc: "PERCENT", percent: D(10), baseCodes: ["BASIC"] }),
      element("FOOD", { calc: "FORMULA", formula: "MIN(BASIC * 0.05, 120)", proration: "NONE" }),
    ];
    const result = computeMonth({
      defs,
      rows: [...rows, row("SITE", 0), row("FOOD", 0)],
      oneOffs: [],
      facts: month(full),
    });
    expect(result.earnings.find((l) => l.element.code === "SITE")?.amount.toFixed(2)).toBe("317.00");
    expect(result.earnings.find((l) => l.element.code === "FOOD")?.amount.toFixed(2)).toBe("120.00");
  });

  it("pays a daily rate for each paid day at the rate in force that day", () => {
    const wage = element("DAILY", { calc: "DAYS_RATE", quantitySource: "PAID_DAYS", classification: "BASIC_PAY" });
    const attendance = Array.from({ length: 31 }, (_, i) => ({
      date: day(`2026-10-${String(i + 1).padStart(2, "0")}`),
      worked: i % 7 !== 4,
      paid: i % 7 !== 4,
      hours: D(8),
    }));
    const dailyRows = [row("DAILY", 100, "2020-01-01", "2026-10-15"), row("DAILY", 120, "2026-10-16")];
    const result = computeMonth({ defs: [wage], rows: dailyRows, oneOffs: [], facts: month(full, 0, attendance) });
    const line = result.earnings[0];
    // Rest day every 7th day from the 5th: 13 paid days to the 15th at 100, 14 after at 120.
    expect(line.quantity?.toString()).toBe("27");
    expect(line.amount.toFixed(2)).toBe("2980.00");
  });

  it("pays a full-month-only element only for a whole month and a one-off entry as entered", () => {
    const defs = [
      element("BONUS", { proration: "FULL_MONTH_ONLY" }),
      element("AWARD", { recurrence: "ONE_OFF", classification: "SUPPLEMENTAL" }),
    ];
    const joiner = month({ joinDate: day("2026-10-05"), terminationDate: null });
    const result = computeMonth({
      defs,
      rows: [row("BONUS", 200)],
      oneOffs: [{ entryId: "x", elementId: "AWARD", amount: D(750), quantity: null }],
      facts: joiner,
    });
    expect(result.earnings.find((l) => l.element.code === "BONUS")?.amount.toFixed(2)).toBe("0.00");
    expect(result.earnings.find((l) => l.element.code === "AWARD")?.amount.toFixed(2)).toBe("750.00");
  });

  it("takes deduction elements before loans and never beyond the pay", () => {
    const defs = [...standard, element("ACCOM", { kind: "DEDUCTION", classification: "VOLUNTARY_DEDUCTION" })];
    const result = computeMonth({ defs, rows: [...rows, row("ACCOM", 300)], oneOffs: [], facts: month(full) });
    const draft = assemblePayslip({
      employeeId: "e",
      daysInMonth: 31,
      unpaidLeaveDays: 0,
      result,
      retro: [],
      extras: undefined,
    });
    expect(draft.deductions.toFixed(2)).toBe("300.00");
    expect(draft.netPay.toFixed(2)).toBe("4753.33");
    expect(draft.components.map((c) => c.kind)).toEqual(["ELEMENT_DEDUCTION"]);
  });

  it("refuses an element whose formula refers back to itself", () => {
    const defs = [
      element("A", { calc: "FORMULA", formula: "B + 1" }),
      element("B", { calc: "FORMULA", formula: "A + 1" }),
    ];
    expect(() => computeMonth({ defs, rows: [row("A", 0), row("B", 0)], oneOffs: [], facts: month(full) })).toThrow(
      /refers to itself/,
    );
  });
});
