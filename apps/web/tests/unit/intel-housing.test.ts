import { describe, expect, it } from "vitest";
import { housingExpiryRows, occupancy, stepBooked, suggestBed, unitRows,
  waiting } from "../../src/intel/ops/housing";
import { enabled } from "../../src/intel/ops/ops-modules";
import { ctx, log, start, withSet } from "../helpers/ops";

const sme = () => withSet(start("hr"), { sector: "sme" });

describe("housing and beds", () => {
  const c = ctx(sme());
  it("is hidden for a bank and an insurer, on for a field business", () => {
    expect(enabled(ctx(start("hr")).set, "housing")).toBe(false);
    expect(enabled(ctx(withSet(start("hr"), { sector: "insurer" })).set,
      "housing")).toBe(false);
    expect(enabled(c.set, "housing")).toBe(true);
  });
  it("counts beds and open beds from the units and the occupancy", () => {
    const units = unitRows(c);
    expect(units.map((u) => u.beds.length)).toEqual([4, 6]);
    expect(units.map((u) => u.open)).toEqual([2, 5]);
  });
  it("suggests the open bed at the hire's own site first, else the nearest",
    () => {
      const [hq, ain] = waiting(c);
      expect(hq!.name).toBe("Faisal Chaudhry");
      // Head office has no unit: Khalidiya (Abu Dhabi) is nearer than Al Ain.
      const sg = suggestBed(c, hq!)!;
      expect(sg.unitId).toBe("un-1");
      expect(sg.sameSite).toBe(false);
      expect(sg.km).toBeLessThan(10);
      const second = suggestBed(c, ain!)!;
      expect(second.unitId).toBe("un-2");
      expect(second.sameSite).toBe(true);
    });
  it("fills a bed on assignment and removes the hire from the waiting list",
    () => {
      const sg = suggestBed(c, waiting(c)[0]!)!;
      const s = log(sme(), { kind: "hs-assign", bedId: sg.bedId,
        personKey: "in-1", name: "Faisal Chaudhry" });
      const after = ctx(s);
      expect(unitRows(after).reduce((n, u) => n + u.open, 0)).toBe(6);
      expect(waiting(after).map((h) => h.id)).toEqual(["in-2"]);
      expect(occupancy(after).get(sg.bedId)!.name).toBe("Faisal Chaudhry");
    });
  it("warns above the company's own limit and says nothing without one",
    () => {
      expect(unitRows(c).every((u) => u.overLimit.length === 0)).toBe(true);
      const limit = ctx(withSet(sme(), { municipal: { perRoom: 1,
        source: "Municipality notice 2026, as read by HR" } }));
      const over = unitRows(limit).flatMap((u) => u.overLimit);
      expect(over.length).toBeGreaterThan(0);
      expect(over[0]!.people).toBeGreaterThan(1);
      const loose = ctx(withSet(sme(), { municipal: { perRoom: 4,
        source: "x" } }));
      expect(unitRows(loose).flatMap((u) => u.overLimit)).toEqual([]);
    });
  it("lists lease and utility dates for the expiry list, soonest first",
    () => {
      const rows = housingExpiryRows(c);
      expect(rows).toHaveLength(4);
      expect(rows[0]!.dueOn <= rows[1]!.dueOn).toBe(true);
      expect(rows.some((r) => r.label.startsWith("Lease"))).toBe(true);
    });
  it("books a move-out checklist and frees the bed", () => {
    const o = occupancy(c).get("un-1-b1")!;
    const s = log(sme(), { kind: "hs-step", personKey: o.key,
      step: "move-out", taskId: "task-new-1" });
    expect(occupancy(ctx(s)).has("un-1-b1")).toBe(false);
    expect(stepBooked(ctx(s), o.key, "move-out")).toBe("task-new-1");
    expect(stepBooked(c, o.key, "move-in")).toBeNull();
  });
});
