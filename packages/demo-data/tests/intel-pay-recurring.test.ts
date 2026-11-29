import { describe, expect, it } from "vitest";
import {
  buildDemoCompany,
  FLEET_COSTS,
  findRecurring,
  recurringLines,
} from "../src/index";

const c = buildDemoCompany();
const found = findRecurring(c, 1000);
const kinds = (k: string) => found.filter((f) => f.kind === k);

describe("recurring-charge finder", () => {
  it("finds a leaver's licence, a duplicate and a price jump", () => {
    expect(kinds("leaver-billed").map((f) => f.personId))
      .toEqual(["emp-014"]);
    expect(kinds("duplicate").map((f) => f.personId)).toEqual(["emp-030"]);
    expect(kinds("price-jump").length).toBeGreaterThanOrEqual(2);
    expect(kinds("unassigned")).toHaveLength(1);
  });

  it("finds a card billed after the car came back and a new bank fee",
    () => {
      expect(kinds("after-return")).toHaveLength(1);
      expect(kinds("after-return")[0]!.evidence[0]!.holder.id)
        .toBe("veh-006");
      expect(kinds("new-charge")).toHaveLength(1);
      expect(kinds("new-charge")[0]!.title).toMatch(/fee/i);
    });

  it("finds nothing for an active person's single seat", () => {
    const people = found.map((f) => f.personId).filter((x) => x !== null);
    expect(new Set(people)).toEqual(new Set(["emp-014", "emp-030"]));
  });

  it("each finding has the three next steps and its evidence", () => {
    for (const f of found) {
      expect(f.steps.map((x) => x.id).sort())
        .toEqual(["ask-supplier", "cancel", "reassign"]);
      expect(f.evidence.length).toBeGreaterThan(0);
      expect(f.monthly > 0n).toBe(true);
    }
  });

  it("the duplicate's saving is the extra seat, a jump's is the rise", () => {
    const dup = kinds("duplicate")[0]!;
    expect(dup.monthly).toBe(dup.evidence[0]!.amount);
    const pro = kinds("price-jump").find((f) => f.source === "pro-retainer")!;
    expect(pro.monthly).toBe(60000n);
  });

  it("the threshold is a setting: raise it and the jumps go", () => {
    expect(findRecurring(c, 5000).filter((f) => f.kind === "price-jump"))
      .toHaveLength(0);
  });

  it("fuel lines are the fleet's own lines, amounts unchanged", () => {
    const fuel = recurringLines(c).filter((l) => l.source === "fuel-card");
    const real = FLEET_COSTS.filter((x) => x.kind === "fuel");
    expect(fuel).toHaveLength(real.length);
    expect(fuel.reduce((n, l) => n + l.amount, 0n))
      .toBe(real.reduce((n, l) => n + l.amount, 0n));
  });

  it("nothing is cancelled: the pay run is untouched", () => {
    expect(c.payRun.totals.net).toBe(93373094n);
  });
});
