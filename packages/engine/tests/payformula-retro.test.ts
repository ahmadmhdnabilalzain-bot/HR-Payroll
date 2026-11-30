import { describe, expect, it } from "vitest";
import {
  computeMonth, monthFacts, retroLines, withoutStandardRows,
  type AssignmentRow, type PaidMonth,
} from "../src/payformula";
import { fils, type Fils } from "../src/money";
import { element, MAX, october, row } from "./payformula-fixture";

const basic = element("BASIC", { standardField: "BASIC" });
const housing = element("HOUSING", { standardField: "HOUSING" });
const employment = { joinDate: "2025-01-01", terminationDate: null };

/** What a month paid under the given history, as a run stores it. */
function paidUnder(rows: AssignmentRow[], year: number,
  month: number): PaidMonth {
  const facts = monthFacts(employment, { year, month },
    { unpaidLeaveDays: 0, attendance: [] });
  const result = computeMonth({ defs: [basic, housing], rows, oneOffs: [],
    facts, maxLength: MAX });
  const paid = new Map<string, Fils>(
    result.earnings.map((l) => [l.element.id, l.amount]));
  return { facts, paid, quantities: new Map() };
}

describe("retroLines", () => {
  const before = [row("BASIC", 5000, "2025-01-01"),
    row("HOUSING", 2000, "2025-01-01")];
  const months = [paidUnder(before, 2026, 8), paidUnder(before, 2026, 9),
    paidUnder(before, 2026, 10)];
  const lines = (rows: AssignmentRow[], m = months) =>
    retroLines([basic, housing], rows, m, MAX);

  it("pays nothing when nothing changed back in time", () => {
    expect(lines(before)).toEqual([]);
  });

  it("pays a back-dated increment as one line per month and element", () => {
    const after = [row("BASIC", 5000, "2025-01-01", "2026-09-15"),
      row("BASIC", 5600, "2026-09-16"), before[1]!];
    expect(lines(after).map((l) => [l.element.code, l.forMonth, l.amount]))
      .toEqual([["BASIC", 9, 30000n], // 600 / 30 x 15 days
        ["BASIC", 10, 60000n]]);
    expect(lines(after).map((l) => l.forYear)).toEqual([2026, 2026]);
  });

  it("counts retro already paid for a month", () => {
    const after = [row("BASIC", 5600, "2025-01-01"), before[1]!];
    const october = paidUnder(before, 2026, 10);
    october.paid.set("BASIC", fils(560000n));
    expect(lines(after, [october])).toEqual([]);
  });

  it("recovers a back-dated cut as a negative line", () => {
    const after = [row("BASIC", 4800, "2025-01-01"), before[1]!];
    expect(lines(after, [months[2]!]).map((l) => l.amount))
      .toEqual([-20000n]);
  });

  it("prices a days element at today's rate on the quantity paid", () => {
    const wage = element("DAILY", { calc: "DAYS_RATE",
      quantitySource: "PAID_DAYS" });
    const facts = monthFacts({ joinDate: "2024-01-01",
      terminationDate: null }, { year: 2026, month: 10 },
    { unpaidLeaveDays: 0, attendance: october() });
    const paid: PaidMonth = { facts, paid: new Map([["DAILY",
      fils(200000n)]]), quantities: new Map([["DAILY", 2000n]]) };
    const out = retroLines([wage], [row("DAILY", 110)], [paid], MAX);
    // 27 days at 110 now; 20 days were paid at 100: 20 x 110 - 2000.
    expect(out.map((l) => l.amount)).toEqual([20000n]);
  });

  it("leaves out the standard rows for a rated worker", () => {
    const rows = [row("BASIC", 1), row("DAILY", 2)];
    expect(withoutStandardRows([basic, element("DAILY")], rows)
      .map((r) => r.elementId)).toEqual(["DAILY"]);
  });
});
