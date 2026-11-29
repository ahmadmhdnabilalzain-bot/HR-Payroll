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
});
