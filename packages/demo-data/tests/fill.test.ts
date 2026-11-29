import { describe, expect, it } from "vitest";
import { AS_OF, buildDemoCompany, headlineTotals } from "../src";
import { fillLeave } from "../src/fill-leave";
import { fillVisas, fillWarnings } from "../src/fill-papers";
import {
  fillAccess,
  fillChanges,
  fillTickets,
  fillTravel,
} from "../src/fill-requests";
import { SEAT_PEOPLE, seatPeople } from "../src/fill-seats";
import { activateWorkforce } from "../src/workforce";

/**
 * The fill files (LEDGER 24v) are additive and finished: nothing they
 * add is open, pending or in the future, so no queue count and no pay
 * figure can move; the people are roster people; the same company gives
 * the same rows.
 */
const c = buildDemoCompany();

describe("the fill files", () => {
  it("name only people on the roster, and the seats are all there", () => {
    expect(seatPeople(c)).toEqual([...SEAT_PEOPLE]);
  });

  it("add only finished requests", () => {
    expect(fillChanges(c).every((r) => r.base === "done")).toBe(true);
    expect(fillAccess(c).every((r) => r.base === "done")).toBe(true);
    expect(fillTickets(c).every((r) => r.base === "solved")).toBe(true);
    expect(fillTravel(c).every((r) => r.base === "done")).toBe(true);
    expect(fillVisas(c).every((r) => r.status === "completed")).toBe(true);
    expect(fillWarnings(c).every((r) => r.status === "closed")).toBe(true);
  });

  it("add leave that is decided and dated before 2026", () => {
    const rows = fillLeave(c);
    expect(rows.length).toBeGreaterThan(30);
    for (const r of rows) {
      expect(r.status === "approved" || r.status === "rejected").toBe(true);
      // 2025: no 2026 balance, no October punch is touched.
      expect(r.endDate.startsWith("2025"), r.id).toBe(true);
      expect(r.endDate < AS_OF, r.id).toBe(true);
      expect(r.halves, r.id).toBeGreaterThan(0);
      expect(r.leaveTypeId).toBe("lt-annual");
    }
  });

  it("use each id once", () => {
    const ids = [...fillChanges(c).map((r) => r.id),
      ...fillAccess(c).map((r) => r.id), ...fillTickets(c).map((r) => r.id),
      ...fillTravel(c).map((r) => r.id), ...fillLeave(c).map((r) => r.id),
      ...fillVisas(c).map((r) => r.id), ...fillWarnings(c).map((r) =>
        r.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("are the same on every build", () => {
    expect(JSON.stringify(fillLeave(buildDemoCompany())))
      .toBe(JSON.stringify(fillLeave(c)));
  });

  it("leave the headline figures alone", () => {
    const h = headlineTotals(c);
    expect(String(h.net)).toBe("93373094");
    expect(String(h.gross)).toBe("93868094");
  });

  it("add nothing for the insurer's or the contractor's people", () => {
    try {
      for (const w of ["insurer", "construction"] as const) {
        activateWorkforce(w);
        const o = buildDemoCompany();
        expect(seatPeople(o), w).toEqual([]);
        expect(fillLeave(o), w).toEqual([]);
        expect(fillChanges(o), w).toEqual([]);
        expect(fillVisas(o), w).toEqual([]);
        expect(fillWarnings(o), w).toEqual([]);
      }
    } finally {
      activateWorkforce("default");
    }
  });
});
