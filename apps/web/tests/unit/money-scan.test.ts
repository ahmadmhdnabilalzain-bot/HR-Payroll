import { describe, expect, it } from "vitest";
import { findMoney } from "../../src/ui/moneyScan";

describe("moneyScan", () => {
  it("still finds a bare four-digit figure", () => {
    expect(findMoney("Gross 1026 net").length).toBeGreaterThan(0);
    expect(findMoney("AED 1,200.00").length).toBeGreaterThan(0);
  });

  it("does not read a count of hours, minutes or days as money", () => {
    expect(findMoney("Rule hours 1026 h")).toEqual([]);
    expect(findMoney("Planned 1026 hours")).toEqual([]);
    expect(findMoney("Overtime 1500 minutes")).toEqual([]);
  });

  it("does not let a unit word hide a figure that only starts like one",
    () => {
      expect(findMoney("Total 1026 hello").length).toBeGreaterThan(0);
    });

  it("does not read a count of share units as money", () => {
    expect(findMoney("Units granted 1,550 units")).toEqual([]);
    expect(findMoney("Units vested 1550 units")).toEqual([]);
    expect(findMoney("12,345,678 units")).toEqual([]);
    // The word is a unit only; a figure beside other words is found.
    expect(findMoney("Total 1,550 Units granted").length).toBeGreaterThan(0);
    expect(findMoney("Total 1550 unitsx").length).toBeGreaterThan(0);
  });

  it("does not read digits before a mask as an amount", () => {
    // The masker writes "AED ••••••" over any long number: a plate or a
    // phone number. The digits before it are the text's own.
    expect(findMoney("Plate 9 AED \u2022\u2022\u2022\u2022\u2022\u2022"))
      .toEqual([]);
    expect(findMoney("+971 AED \u2022\u2022\u2022\u2022\u2022\u2022"))
      .toEqual([]);
    // A real figure written before AED is still found.
    expect(findMoney("Pay 5,000 AED").length).toBeGreaterThan(0);
    expect(findMoney("Pay 5000 AED").length).toBeGreaterThan(0);
    expect(findMoney("Pay 5,000 AED \u2022").length).toBe(1);
  });

  it("lets the named non-money wording through, and only that", () => {
    // Hours against a budget, characters, rows, basis points, minutes.
    expect(findMoney("Active 329.67 of 160 h, over budget")).toEqual([]);
    expect(findMoney("A file over 1,000,000 characters is refused"))
      .toEqual([]);
    expect(findMoney("at most 5000 rows")).toEqual([]);
    expect(findMoney("60 min at 12500 basis points")).toEqual([]);
    expect(findMoney("Premium-weighted total: 5550000 basis-point minutes"))
      .toEqual([]);
    expect(findMoney("Overtime window 1020 to 1140: 60 min")).toEqual([]);
    expect(findMoney("/feed/people?format=csv&limit=1000")).toEqual([]);
    expect(findMoney("Under AED 10,000")).toEqual([]);
    expect(findMoney("such as 250000 or 250000.50")).toEqual([]);
    expect(findMoney("Example: social reach below 8,000")).toEqual([]);
    expect(findMoney("Social reach is below 8,000")).toEqual([]);
    // The same shapes with a figure of pay are still found.
    expect(findMoney("Net 329.67 of salary").length).toBeGreaterThan(0);
    expect(findMoney("Pay 12500 basis").length).toBeGreaterThan(0);
    expect(findMoney("Salary 12500 basis points").length)
      .toBeGreaterThan(0);
    expect(findMoney("Net 12500 rows").length).toBeGreaterThan(0);
    expect(findMoney("AED 5,000 characters").length).toBeGreaterThan(0);
    expect(findMoney("Salary AED 10,000 this month").length)
      .toBeGreaterThan(0);
    expect(findMoney("Bonus 250000 paid").length).toBeGreaterThan(0);
  });

  it("does not read an energy figure with its kWh unit as money", () => {
    // The unit follows the figure directly: kWh, or the Arabic unit.
    expect(findMoney("1234 kWh")).toEqual([]);
    expect(findMoney("Energy 1234 kWh")).toEqual([]);
    expect(findMoney("1,234 kWh")).toEqual([]);
    expect(findMoney("1,234.5 kWh")).toEqual([]);
    expect(findMoney("1234 KWH")).toEqual([]);
    expect(findMoney("Energy 1234 \u0643.\u0648.\u0633")).toEqual([]);
    expect(findMoney("1234 \u0643.\u0648.\u0633")).toEqual([]);
    // The same digits without the unit are still found.
    expect(findMoney("1234").length).toBeGreaterThan(0);
    expect(findMoney("Energy 1234").length).toBeGreaterThan(0);
    expect(findMoney("1,234").length).toBeGreaterThan(0);
    // The unit must be a whole word, so "kWhx" is not a unit.
    expect(findMoney("Energy 1234 kWhx").length).toBeGreaterThan(0);
    expect(findMoney("Energy 1,234 kWhx").length).toBeGreaterThan(0);
    expect(findMoney("Energy 1234 \u0643.\u0648.\u0633\u0629").length)
      .toBeGreaterThan(0);
  });
});
