import { describe, expect, it } from "vitest";
import {
  PERIOD_MOVES,
  PLACEMENT_HORIZON_MONTHS,
  canMovePeriod,
  dubaiDate,
  nextPeriod,
  periodOf,
  placePosting,
  type PeriodStatus,
  type PlacementInput,
  type PlacementKind,
} from "../src/ledger";

const code = (c: string) => expect.objectContaining({ code: c });

describe("dubaiDate", () => {
  it("is the UTC date before 20:00 UTC and the next day after", () => {
    expect(dubaiDate("2026-03-31T19:59:59.999Z")).toBe("2026-03-31");
    expect(dubaiDate("2026-03-31T20:00:00.000Z")).toBe("2026-04-01");
  });

  it("rolls the month and the year", () => {
    expect(dubaiDate("2026-12-31T22:00:00Z")).toBe("2027-01-01");
    expect(dubaiDate("2028-02-28T21:00:00Z")).toBe("2028-02-29");
  });

  it("refuses anything that is not a UTC instant", () => {
    for (const bad of ["2026-03-31", "2026-03-31T10:00:00+04:00", "x"]) {
      expect(() => dubaiDate(bad)).toThrow(code("INVALID_INSTANT"));
    }
  });
});

describe("periods", () => {
  it("names and steps months", () => {
    expect(periodOf("2026-03-31")).toBe("2026-03");
    expect(nextPeriod("2026-03")).toBe("2026-04");
    expect(nextPeriod("2026-12")).toBe("2027-01");
    expect(nextPeriod("2026-09")).toBe("2026-10");
  });

  it("closed is final; soft-closed may reopen or close", () => {
    expect(PERIOD_MOVES.closed).toEqual([]);
    expect(canMovePeriod("open", "soft-closed")).toBe(true);
    expect(canMovePeriod("open", "closed")).toBe(false);
    expect(canMovePeriod("soft-closed", "open")).toBe(true);
    expect(canMovePeriod("soft-closed", "closed")).toBe(true);
    expect(canMovePeriod("closed", "open")).toBe(false);
  });
});

const status = (m: Record<string, PeriodStatus>) => (p: string) =>
  m[p] ?? "open";

function place(kind: PlacementKind, date: string,
  m: Record<string, PeriodStatus>, over: Partial<PlacementInput> = {}) {
  return placePosting({ kind, date, statusOf: status(m),
    hasException: false, closePeriodHolder: false, ...over });
}

const OPEN = { postingDate: "2026-03-15", originalPeriod: null };

describe("the lock matrix, every cell", () => {
  describe("system posting of a late event", () => {
    it("open: posts on its date", () => {
      expect(place("system", "2026-03-15", {})).toEqual(OPEN);
    });
    it("soft-closed: next open period, tagged", () => {
      expect(place("system", "2026-03-15", { "2026-03": "soft-closed" }))
        .toEqual({ postingDate: "2026-04-01", originalPeriod: "2026-03" });
    });
    it("closed: next open period, tagged", () => {
      expect(place("system", "2026-03-15", { "2026-03": "closed" }))
        .toEqual({ postingDate: "2026-04-01", originalPeriod: "2026-03" });
    });
    it("skips closed months to the first open one", () => {
      const m: Record<string, PeriodStatus> = { "2026-03": "closed",
        "2026-04": "closed", "2026-05": "soft-closed" };
      expect(place("system", "2026-03-15", m)).toEqual({
        postingDate: "2026-06-01", originalPeriod: "2026-03" });
    });
    it("crosses the year end", () => {
      expect(place("system", "2026-12-20", { "2026-12": "closed" }))
        .toEqual({ postingDate: "2027-01-01", originalPeriod: "2026-12" });
    });
    it("waits when no month in the horizon is open", () => {
      const all = { statusOf: () => "closed" as PeriodStatus };
      expect(() => placePosting({ kind: "system", date: "2026-03-15",
        hasException: false, closePeriodHolder: false, ...all }))
        .toThrow(code("NO_OPEN_PERIOD"));
      expect(PLACEMENT_HORIZON_MONTHS).toBe(36);
    });
    it("a lock exception does not move a system posting", () => {
      expect(place("system", "2026-03-15", { "2026-03": "closed" },
        { hasException: true }).postingDate).toBe("2026-04-01");
    });
  });

  describe("manual journal", () => {
    it("open: posts on its date", () => {
      expect(place("manual", "2026-03-15", {})).toEqual(OPEN);
    });
    it("soft-closed: a close-period holder posts on its date", () => {
      expect(place("manual", "2026-03-15", { "2026-03": "soft-closed" },
        { closePeriodHolder: true })).toEqual(OPEN);
    });
    it("soft-closed: anyone else is refused", () => {
      expect(() => place("manual", "2026-03-15",
        { "2026-03": "soft-closed" })).toThrow(code("PERIOD_SOFT_CLOSED"));
    });
    it("closed: refused, even for a close-period holder", () => {
      expect(() => place("manual", "2026-03-15", { "2026-03": "closed" },
        { closePeriodHolder: true })).toThrow(code("PERIOD_CLOSED"));
    });
    it("closed: a lock exception lets it post on its date", () => {
      expect(place("manual", "2026-03-15", { "2026-03": "closed" },
        { hasException: true })).toEqual(OPEN);
    });
  });

  describe("reversal of a journal in the period", () => {
    it("open: original date", () => {
      expect(place("reversal", "2026-03-15", {})).toEqual(OPEN);
    });
    it("soft-closed: next open period, tagged", () => {
      expect(place("reversal", "2026-03-15", { "2026-03": "soft-closed" }))
        .toEqual({ postingDate: "2026-04-01", originalPeriod: "2026-03" });
    });
    it("closed: next open period, tagged", () => {
      expect(place("reversal", "2026-03-15", { "2026-03": "closed" }))
        .toEqual({ postingDate: "2026-04-01", originalPeriod: "2026-03" });
    });
    it("closed with a lock exception: original date", () => {
      expect(place("reversal", "2026-03-15", { "2026-03": "closed" },
        { hasException: true })).toEqual(OPEN);
    });
  });
});
