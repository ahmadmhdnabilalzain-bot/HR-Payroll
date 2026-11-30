import { describe, expect, it } from "vitest";
import {
  CONTRIB_PRORATION_PACKS,
  GPSSA_PACKS,
  daysEmployedIn,
  fils,
  proratedContributions,
  type ContribInput,
} from "../src";

const base: ContribInput = { scheme: "gpssa-dl57", onDate: "2026-11-01",
  basic: fils(1500000n), allowances: fils(500000n), daysWorked: 12,
  daysInMonth: 30, partial: "joining" };

describe("the proration pack", () => {
  it("gives every sourced value a source, and none to the rest", () => {
    for (const pack of CONTRIB_PRORATION_PACKS) {
      for (const [key, p] of Object.entries(pack.params)) {
        if (p.status === "unsourced") {
          expect([key, p.value, p.source]).toEqual([key, null, null]);
        } else {
          expect([key, (p.source?.note.length ?? 0) > 0]).toEqual([key,
            true]);
        }
      }
    }
  });
});

describe("pro-rated contribution lines", () => {
  it("use the sourced salary base: basic plus regular allowances", () => {
    const lines = proratedContributions(base);
    expect(lines.map((l) => [l.side, l.computed, l.amount])).toEqual([
      ["employee", true, 220000n], ["employer", true, 300000n]]);
    const baseValue = lines[0]?.values.find((v) => v.key ===
      "gpssaContributionSalaryBase");
    expect(baseValue).toMatchObject({ value: "wage", status: "official" });
    const rate = lines[0]?.values.find((v) => v.key ===
      "gpssaDl57EmployeeBps");
    expect(rate).toMatchObject({ value: "1100", status: "official" });
    expect(rate?.source?.note).toMatch(/Decree-Law 57 of 2023/);
  });

  it("are Not computed while the salary base has no source", () => {
    const unsourced = GPSSA_PACKS.map((p) => ({ ...p, params: { ...p.params,
      gpssaContributionSalaryBase: { value: null, status: "unsourced" as const,
        source: null } } }));
    const lines = proratedContributions(base, undefined,
      { gpssa: unsourced, proration: CONTRIB_PRORATION_PACKS });
    expect(lines.map((l) => [l.side, l.computed, l.amount])).toEqual([
      ["employee", false, null], ["employer", false, null]]);
    expect(lines[0]?.reasons.join(" ")).toMatch(
      /Contribution salary base: no source.*Art 5\(2\)/);
    // The values are still listed with their sources and statuses.
    const rate = lines[0]?.values.find((v) => v.key ===
      "gpssaDl57EmployeeBps");
    expect(rate).toMatchObject({ value: "1100", status: "official" });
  });

  it("DL57: a part month counts as a full month (no cut by days)", () => {
    const [emp, er] = proratedContributions(base,
      { gpssaContributionSalaryBase: "basic" });
    expect(emp?.computed).toBe(true);
    // 15,000.00 x 11% = 1,650.00, x 1/1.
    expect(emp?.fullMonth).toBe(165000n);
    expect(emp?.amount).toBe(165000n);
    expect(emp?.method).toBe("full-month");
    // Employer: 15% less the 2.5% support below 20,000: 12.5%.
    expect(er?.amount).toBe(187500n);
    expect(er?.values.find((v) => v.key === "gpssaContributionSalaryBase")
      ?.overridden).toBe(true);
  });

  it("Law 7: nothing for a partial leaving month", () => {
    const [emp, er] = proratedContributions({ ...base,
      scheme: "gpssa-law7", partial: "leaving" },
    { gpssaContributionSalaryBase: "wage" });
    expect(emp?.fullMonth).toBe(100000n);
    expect(emp?.amount).toBe(0n);
    expect(er?.amount).toBe(0n);
  });

  it("Law 7 joining month: not computed, the method is unsourced", () => {
    const [emp] = proratedContributions({ ...base, scheme: "gpssa-law7" },
      { gpssaContributionSalaryBase: "wage" });
    expect(emp?.computed).toBe(false);
    expect(emp?.reasons.join(" ")).toMatch(/joining month/);
  });

  it("pro-rata by days when a method says so (override)", () => {
    const [emp] = proratedContributions(base, {
      gpssaContributionSalaryBase: "basic",
      contribDl57JoiningMethod: "pro-rata-days" });
    // 1,650.00 x 12 / 30 = 660.00
    expect(emp?.amount).toBe(66000n);
    expect(emp?.factor).toEqual({ num: 12, den: 30 });
    expect(emp?.values.some((v) => v.key === "contribDaysBasis"))
      .toBe(true);
  });

  it("keeps the salary between the pack's limits", () => {
    const [emp] = proratedContributions({ ...base, basic: fils(9000000n),
      partial: "none", daysWorked: 30 },
    { gpssaContributionSalaryBase: "basic" });
    expect(emp?.salary).toBe(7000000n);
  });

  it("GCC nationals: never computed, with the reason", () => {
    const [emp] = proratedContributions({ ...base,
      scheme: "gcc-national" }, { gpssaContributionSalaryBase: "basic" });
    expect(emp?.computed).toBe(false);
    expect(emp?.reasons.join(" ")).toMatch(/GCC nationals/);
  });

  it("refuses impossible days", () => {
    expect(() => proratedContributions({ ...base, daysWorked: 31 }))
      .toThrow("days worked");
    expect(() => proratedContributions({ ...base, partial: "none" }))
      .toThrow("joining or leaving");
  });
});

describe("days employed in a month", () => {
  it("counts calendar days and names the partial end", () => {
    expect(daysEmployedIn("2026-11-19", null, 2026, 11)).toEqual({
      daysWorked: 12, daysInMonth: 30, partial: "joining" });
    expect(daysEmployedIn("2020-01-01", "2026-11-10", 2026, 11))
      .toEqual({ daysWorked: 10, daysInMonth: 30, partial: "leaving" });
    expect(daysEmployedIn("2020-01-01", null, 2026, 2)).toEqual({
      daysWorked: 28, daysInMonth: 28, partial: "none" });
    expect(daysEmployedIn("2027-01-01", null, 2026, 11).daysWorked)
      .toBe(0);
  });
});
