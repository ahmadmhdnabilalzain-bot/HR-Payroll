import { describe, expect, it } from "vitest";
import {
  WEEKENDS,
  backdatedBy,
  isLargeManual,
  isRoundAmount,
  lacksNarration,
  postedAfterPeriodEnd,
  rarePreparers,
  restDayReason,
  uaeDay,
  type JetEntry,
} from "./jet-rules";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

function entry(overrides: Partial<JetEntry> = {}): JetEntry {
  return {
    id: "e1",
    number: "JV-1",
    date: day("2026-06-10"),
    narration: "Accrual of June rent for the Mussafah yard",
    total: 5_000,
    manual: true,
    createdById: "u1",
    createdByName: "Accountant",
    createdAt: new Date("2026-06-10T06:00:00Z"),
    postedAt: new Date("2026-06-10T06:00:00Z"),
    ...overrides,
  };
}

describe("uaeDay", () => {
  it("moves a late-evening UTC instant to the next UAE day", () => {
    expect(uaeDay(new Date("2026-06-10T21:30:00Z")).toISOString()).toBe("2026-06-11T00:00:00.000Z");
    expect(uaeDay(new Date("2026-06-10T19:59:00Z")).toISOString()).toBe("2026-06-10T00:00:00.000Z");
  });
});

describe("isLargeManual", () => {
  it("selects manual entries at or above the threshold only", () => {
    expect(isLargeManual(entry({ total: 100_000 }), 100_000)).toBe(true);
    expect(isLargeManual(entry({ total: 99_999.99 }), 100_000)).toBe(false);
    expect(isLargeManual(entry({ total: 500_000, manual: false }), 100_000)).toBe(false);
  });
});

describe("postedAfterPeriodEnd", () => {
  const yearEnd = day("2026-12-31");
  it("flags an entry dated in the year but posted after the year end", () => {
    const e = entry({ date: day("2026-12-31"), postedAt: new Date("2027-01-03T08:00:00Z") });
    expect(postedAfterPeriodEnd(e, yearEnd, 5)).toBe("Posted after the year end");
  });
  it("flags a posting more than the grace days after its month ended", () => {
    const e = entry({ date: day("2026-03-15"), postedAt: new Date("2026-04-07T08:00:00Z") });
    expect(postedAfterPeriodEnd(e, yearEnd, 5)).toBe("Posted 7 days after its month ended");
  });
  it("accepts a posting within the grace days", () => {
    const e = entry({ date: day("2026-03-31"), postedAt: new Date("2026-04-05T08:00:00Z") });
    expect(postedAfterPeriodEnd(e, yearEnd, 5)).toBeNull();
  });
  it("uses the creation time when the entry has no posting time", () => {
    const e = entry({ date: day("2026-03-01"), postedAt: null, createdAt: new Date("2026-05-01T08:00:00Z") });
    expect(postedAfterPeriodEnd(e, yearEnd, 5)).toBe("Posted 31 days after its month ended");
  });
});

describe("restDayReason", () => {
  const holidays = new Map([["2026-12-02", "National Day"]]);
  const satSun = WEEKENDS["sat-sun"].days;
  it("names a holiday on the entry date", () => {
    const e = entry({ date: day("2026-12-02"), postedAt: new Date("2026-12-04T08:00:00Z") });
    expect(restDayReason(e, satSun, holidays)).toBe("Dated on National Day");
  });
  it("flags a posting on a Saturday under the Saturday-Sunday weekend", () => {
    // 13 June 2026 is a Saturday; the entry is dated Friday 12 June.
    const e = entry({ date: day("2026-06-12"), postedAt: new Date("2026-06-13T09:00:00Z") });
    expect(restDayReason(e, satSun, holidays)).toBe("Posted on a weekend");
    expect(restDayReason(e, WEEKENDS["fri-sat"].days, holidays)).toBe("Dated on a weekend; Posted on a weekend");
  });
  it("returns null on an ordinary working day", () => {
    expect(restDayReason(entry(), satSun, holidays)).toBeNull();
  });
});

describe("rarePreparers", () => {
  it("counts manual entries per preparer and keeps those at or under the limit", () => {
    const entries = [
      entry({ createdById: "a" }),
      entry({ createdById: "a" }),
      entry({ createdById: "b" }),
      entry({ createdById: "c", manual: false }),
    ];
    const rare = rarePreparers(entries, 1);
    expect([...rare]).toEqual([["b", 1]]);
  });
});

describe("isRoundAmount", () => {
  it("selects whole multiples above the minimum", () => {
    expect(isRoundAmount(50_000, 1_000, 10_000)).toBe(true);
    expect(isRoundAmount(50_000.5, 1_000, 10_000)).toBe(false);
    expect(isRoundAmount(51_250, 1_000, 10_000)).toBe(false);
    expect(isRoundAmount(5_000, 1_000, 10_000)).toBe(false);
  });
  it("never selects with a zero multiple", () => {
    expect(isRoundAmount(50_000, 0, 0)).toBe(false);
  });
});

describe("lacksNarration", () => {
  it("treats empty, short and generic narrations as missing", () => {
    expect(lacksNarration("")).toBe(true);
    expect(lacksNarration(null)).toBe(true);
    expect(lacksNarration("  JV ")).toBe(true);
    expect(lacksNarration("Adjustment")).toBe(true);
    expect(lacksNarration("misc")).toBe(true);
    expect(lacksNarration("Bank charges for March")).toBe(false);
  });
});

describe("backdatedBy", () => {
  it("returns the gap when the date is more than the allowed days before entry", () => {
    const e = entry({ date: day("2026-06-01"), createdAt: new Date("2026-06-20T05:00:00Z") });
    expect(backdatedBy(e, 7)).toBe(19);
    expect(backdatedBy(e, 30)).toBeNull();
  });
  it("ignores entries dated ahead of entry", () => {
    const e = entry({ date: day("2026-06-30"), createdAt: new Date("2026-06-20T05:00:00Z") });
    expect(backdatedBy(e, 0)).toBeNull();
  });
});
