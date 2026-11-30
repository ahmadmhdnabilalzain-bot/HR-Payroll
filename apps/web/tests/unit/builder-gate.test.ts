import { GROUP_AREA_IDS } from "../../src/entities/areaIds";
import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { builderHiddenIds, builderOn } from "../../src/reports/builder/gate-on";
import { areasFor, mayOpen, panelOf } from "../../src/nav/registry";
import { seatOf } from "../../src/nav/seats";
import { sayWV, WV } from "../../src/reports/builder/words-views";

const IDS = ["reports.builder", "reports.feed", "reports.statutory"];
const as = (role: Role, on: boolean): DemoState => ({ ...INITIAL, role,
  rbuilder: { ...INITIAL.rbuilder, on } });
const listed = (s: DemoState): string[] => {
  const seat = seatOf(s);
  return [...areasFor(seat).map((a) => a.id),
    ...panelOf(seat, "reports").flatMap((g) => g.areas.map((a) => a.id))];
};

describe("builder gate", () => {
  it("is ON by default; OFF hides the three areas", () => {
    expect(builderOn(INITIAL)).toBe(true);
    expect(builderHiddenIds(INITIAL)).toEqual([]);
    expect(builderHiddenIds(as("hr", false))).toEqual(IDS);
  });
  it("tolerates a state without the slice", () => {
    expect(builderOn({})).toBe(false);
    // The group's areas are hidden too: without the entities slice
    // Group view is off.
    expect(seatOf({ role: "hr", seatGrants: [], readOnly: false }).hidden)
      .toEqual([...IDS, ...GROUP_AREA_IDS]);
  });
  for (const role of ["hr", "gm"] as const) {
    it(`${role}: unlisted while OFF, listed while ON`, () => {
      for (const id of IDS) expect(listed(as(role, false))).not
        .toContain(id);
      for (const id of IDS) expect(listed(as(role, true))).toContain(id);
    });
    it(`${role}: the routes stay reachable while OFF`, () => {
      const seat = seatOf(as(role, false));
      expect(mayOpen(seat, { section: "reports", rest: ["builder"] }))
        .toBe(true);
    });
  }
  it("it, manager and employee never get the pages", () => {
    for (const role of ["it", "manager", "employee"] as const) {
      expect(mayOpen(seatOf(as(role, true)),
        { section: "reports", rest: ["builder"] })).toBe(false);
      for (const id of IDS) expect(listed(as(role, true))).not
        .toContain(id);
    }
  });
  it("every word has both languages and the same placeholders", () => {
    const holes = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const [k, w] of Object.entries(WV)) {
      expect(w.en, k).not.toBe("");
      expect(w.ar, k).not.toBe("");
      expect(holes(w.ar), k).toEqual(holes(w.en));
      expect(/approved/i.test(w.en)).toBe(false);
    }
    expect(sayWV("ar", "saved", { name: "س" })).toContain("س");
  });
});
