import { describe, expect, it } from "vitest";
import { D, type Decimal } from "@/server/money";
import { element } from "./test-element";
import { computeMonth } from "./calc";
import { monthFacts } from "./facts";
import { retroLines, type PaidMonth } from "./retro";
import { standardHistory } from "./standard-history";
import type { AssignmentRow } from "./types";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const basic = element("BASIC", { standardField: "BASIC", classification: "BASIC_PAY" });
const housing = element("HOUSING", { standardField: "HOUSING" });
const employment = { joinDate: day("2025-01-01"), terminationDate: null };

/** What a month paid under the given history, as a run stores it. */
function paidUnder(rows: AssignmentRow[], year: number, month: number): PaidMonth {
  const facts = monthFacts(employment, { year, month }, { unpaidLeaveDays: 0, attendance: [] });
  const result = computeMonth({ defs: [basic, housing], rows, oneOffs: [], facts });
  const paid = new Map<string, Decimal>(result.earnings.map((l) => [l.element.id, l.amount]));
  return { facts, paid, quantities: new Map() };
}

describe("retroLines", () => {
  const before: AssignmentRow[] = [
    { elementId: "BASIC", amount: D(5000), quantity: null, from: day("2025-01-01"), to: null },
    { elementId: "HOUSING", amount: D(2000), quantity: null, from: day("2025-01-01"), to: null },
  ];
  const months = [paidUnder(before, 2026, 8), paidUnder(before, 2026, 9), paidUnder(before, 2026, 10)];

  it("pays nothing when nothing changed back in time", () => {
    expect(retroLines([basic, housing], before, months)).toEqual([]);
  });

  it("pays a back-dated increment as one labelled line per month and element", () => {
    const after: AssignmentRow[] = [
      { elementId: "BASIC", amount: D(5000), quantity: null, from: day("2025-01-01"), to: day("2026-09-15") },
      { elementId: "BASIC", amount: D(5600), quantity: null, from: day("2026-09-16"), to: null },
      before[1],
    ];
    const lines = retroLines([basic, housing], after, months);
    expect(lines.map((l) => [l.element.code, l.forMonth, l.amount.toFixed(2)])).toEqual([
      ["BASIC", 9, "300.00"], // 600 / 30 x 15 days
      ["BASIC", 10, "600.00"],
    ]);
  });

  it("counts retro already paid for a month", () => {
    const after: AssignmentRow[] = [{ ...before[0], amount: D(5600) }, before[1]];
    const october = paidUnder(before, 2026, 10);
    october.paid.set("BASIC", D(5600));
    expect(retroLines([basic, housing], after, [october])).toEqual([]);
  });
});

describe("standardHistory", () => {
  it("rebuilds the salary history the payroll used from the record and the revisions", () => {
    const record = { basic: 5600, housing: 2000, transport: 0, other: 0 };
    const revision = {
      effectiveDate: day("2026-09-16"),
      applied: true,
      old: { basic: 5000, housing: 2000, transport: 0, other: 0 },
      new: record,
    };
    const segments = standardHistory(record, [revision], day("2025-01-01"));
    expect(
      segments.map((s) => [
        s.from.toISOString().slice(0, 10),
        s.to?.toISOString().slice(0, 10) ?? null,
        s.pay.basic.toFixed(2),
      ]),
    ).toEqual([
      ["2025-01-01", "2026-09-15", "5000.00"],
      ["2026-09-16", null, "5600.00"],
    ]);
  });

  it("carries the new pay of an approved revision not yet on the record", () => {
    const record = { basic: 5000, housing: 0, transport: 0, other: 0 };
    const revision = { effectiveDate: day("2026-12-01"), applied: false, old: record, new: { ...record, basic: 5500 } };
    expect(standardHistory(record, [revision], day("2025-01-01")).map((s) => s.pay.basic.toFixed(2))).toEqual([
      "5000.00",
      "5500.00",
    ]);
  });
});
