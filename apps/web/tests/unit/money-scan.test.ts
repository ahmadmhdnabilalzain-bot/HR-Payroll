import { describe, expect, it } from "vitest";
import { findMoney } from "../../src/ui/moneyScan";

describe("moneyScan", () => {
  it("still finds a bare four-digit figure", () => {
    expect(findMoney("Gross 1026 net").length).toBeGreaterThan(0);
    expect(findMoney("AED 1,200.00").length).toBeGreaterThan(0);
  });

  it("still finds a raise written as 'from 4000 to 5000.'", () => {
    expect(findMoney("Salary raised from 4000 to 5000.").length)
      .toBeGreaterThan(0);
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

  it("does not read hours, clock minutes or basis points as money", () => {
    expect(findMoney("329.67 of 160 h, over budget")).toEqual([]);
    expect(findMoney("Overtime window 1020 to 1140: 60 min")).toEqual([]);
    expect(findMoney("at 12500 basis points")).toEqual([]);
    expect(findMoney("Pay 329.67 of 160 dirhams").length).toBeGreaterThan(0);
  });
});
