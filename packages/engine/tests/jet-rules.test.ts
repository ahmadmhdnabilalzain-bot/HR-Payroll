import { describe, expect, it } from "vitest";
import {
  AR,
  EN,
  backdatedBy,
  findingText,
  isLargeManual,
  isRoundAmount,
  jetConfigFrom,
  lacksNarration,
  localDay,
  postedAfterPeriodEnd,
  rarePreparers,
  restDayReasons,
  runJetTests,
  WEEKEND_PATTERNS,
  type JetEntry,
} from "../src/jet";
import { JET_PACKS } from "../src/rules/jet-pack";

const AED = (n: number): bigint => BigInt(Math.round(n * 100));
const GENERIC = "-,.,na,n/a,nil,jv,journal,adjustment,adj,entry,test"
  .split(",");

function entry(o: Partial<JetEntry> = {}): JetEntry {
  return { journalId: "e1", number: "JV-1", entryDate: "2026-06-10",
    postingDate: "2026-06-10", createdAt: "2026-06-10T06:00:00.000Z",
    memo: "Accrual of June rent for the yard", total: AED(5000),
    manual: true, createdBy: "u1", preparedBy: null, ...o };
}

describe("localDay", () => {
  it("moves a late-evening UTC instant to the next local day", () => {
    expect(localDay("2026-06-10T21:30:00.000Z", 4)).toBe("2026-06-11");
    expect(localDay("2026-06-10T19:59:00.000Z", 4)).toBe("2026-06-10");
  });
});

describe("isLargeManual", () => {
  it("selects manual entries at or above the threshold only", () => {
    const t = AED(100_000);
    expect(isLargeManual(entry({ total: AED(100_000) }), t)).toBe(true);
    expect(isLargeManual(entry({ total: AED(99_999.99) }), t)).toBe(false);
    expect(isLargeManual(entry({ total: AED(500_000), manual: false }), t))
      .toBe(false);
  });
});

describe("postedAfterPeriodEnd", () => {
  const yearEnd = "2026-12-31";
  it("flags an entry dated in the year but posted after the year end", () => {
    const e = entry({ entryDate: "2026-12-31", postingDate: "2027-01-03" });
    expect(postedAfterPeriodEnd(e, yearEnd, 5))
      .toEqual({ code: "POSTED_AFTER_YEAR_END" });
  });
  it("flags a posting more than the grace days after its month ended", () => {
    const e = entry({ entryDate: "2026-03-15", postingDate: "2026-04-07" });
    expect(postedAfterPeriodEnd(e, yearEnd, 5))
      .toEqual({ code: "POSTED_LATE_AFTER_MONTH", days: 7 });
  });
  it("accepts a posting within the grace days", () => {
    const e = entry({ entryDate: "2026-03-31", postingDate: "2026-04-05" });
    expect(postedAfterPeriodEnd(e, yearEnd, 5)).toBeNull();
  });
  it("counts a long gap in days", () => {
    const e = entry({ entryDate: "2026-03-01", postingDate: "2026-05-01" });
    expect(postedAfterPeriodEnd(e, yearEnd, 5))
      .toEqual({ code: "POSTED_LATE_AFTER_MONTH", days: 31 });
  });
});

describe("restDayReasons", () => {
  const holidays = { "2026-12-02": "National Day" };
  const satSun = WEEKEND_PATTERNS["sat-sun"]!;
  it("names a holiday on the entry date", () => {
    const e = entry({ entryDate: "2026-12-02", postingDate: "2026-12-04" });
    expect(restDayReasons(e, satSun, holidays))
      .toEqual([{ code: "DATED_ON_HOLIDAY", name: "National Day" }]);
  });
  it("flags a posting on a Saturday under the Saturday-Sunday weekend", () => {
    // 13 June 2026 is a Saturday; the entry is dated Friday 12 June.
    const e = entry({ entryDate: "2026-06-12", postingDate: "2026-06-13" });
    expect(restDayReasons(e, satSun, holidays))
      .toEqual([{ code: "POSTED_ON_WEEKEND" }]);
    expect(restDayReasons(e, WEEKEND_PATTERNS["fri-sat"]!, holidays))
      .toEqual([{ code: "DATED_ON_WEEKEND" }, { code: "POSTED_ON_WEEKEND" }]);
  });
  it("returns nothing on an ordinary working day", () => {
    expect(restDayReasons(entry(), satSun, holidays)).toEqual([]);
  });
});

describe("rarePreparers", () => {
  it("counts manual entries per preparer and keeps those at the limit", () => {
    const entries = [entry({ createdBy: "a" }), entry({ createdBy: "a" }),
      entry({ createdBy: "b" }), entry({ createdBy: "c", manual: false })];
    expect([...rarePreparers(entries, 1)]).toEqual([["b", 1]]);
  });
});

describe("isRoundAmount", () => {
  const m = AED(1000);
  const min = AED(10_000);
  it("selects whole multiples above the minimum", () => {
    expect(isRoundAmount(AED(50_000), m, min)).toBe(true);
    expect(isRoundAmount(AED(50_000.5), m, min)).toBe(false);
    expect(isRoundAmount(AED(51_250), m, min)).toBe(false);
    expect(isRoundAmount(AED(5_000), m, min)).toBe(false);
  });
  it("never selects with a zero multiple", () => {
    expect(isRoundAmount(AED(50_000), 0n, 0n)).toBe(false);
  });
});

describe("lacksNarration", () => {
  it("treats empty, short and generic narrations as missing", () => {
    const lack = (t: string | null) => lacksNarration(t, GENERIC, 6);
    expect(lack("")).toBe(true);
    expect(lack(null)).toBe(true);
    expect(lack("  JV ")).toBe(true);
    expect(lack("Adjustment")).toBe(true);
    expect(lack("misc")).toBe(true);
    expect(lack("Bank charges for March")).toBe(false);
  });
});

describe("backdatedBy", () => {
  it("returns the gap when the date is more than the allowed days back", () => {
    const e = entry({ entryDate: "2026-06-01",
      createdAt: "2026-06-20T05:00:00.000Z" });
    expect(backdatedBy(e, 7, 4)).toBe(19);
    expect(backdatedBy(e, 30, 4)).toBeNull();
  });
  it("ignores entries dated ahead of entry", () => {
    const e = entry({ entryDate: "2026-06-30",
      createdAt: "2026-06-20T05:00:00.000Z" });
    expect(backdatedBy(e, 0, 4)).toBeNull();
  });
});

describe("rule pack and run", () => {
  const company = { yearEnd: "2026-12-31",
    holidays: { "2026-12-02": "National Day" } };
  const cfg = () => jetConfigFrom("2026-12-01",
    { weekendPattern: "sat-sun" }, company);

  it("keeps every threshold a convention and the weekend unsourced", () => {
    const p = JET_PACKS[0]!.params;
    for (const [k, v] of Object.entries(p)) {
      expect(v.status, k).toBe(k === "weekendPattern"
        ? "unsourced" : "convention");
    }
  });
  it("refuses to run without the company's weekend pattern", () => {
    expect(() => jetConfigFrom("2026-12-01", {}, company))
      .toThrow(/unsourced/);
    expect(() => jetConfigFrom("2026-12-01", { weekendPattern: "mon" },
      company)).toThrow(/known names/);
  });
  it("finds a round, backdated, thinly narrated manual journal", () => {
    const e = entry({ total: AED(50_000), memo: "adj",
      entryDate: "2026-05-01", postingDate: "2026-06-22",
      createdAt: "2026-06-22T05:00:00.000Z" });
    const codes = runJetTests([e], cfg()).map((f) => f.code);
    expect(codes).toEqual(["POSTED_LATE_AFTER_MONTH", "RARE_PREPARER",
      "ROUND_AMOUNT", "NO_NARRATION", "BACKDATED"]);
  });
  it("leaves document-raised journals to the timing tests only", () => {
    const e = entry({ manual: false, total: AED(500_000), memo: "x",
      entryDate: "2026-06-12", postingDate: "2026-06-13" });
    expect(runJetTests([e], cfg()).map((f) => f.code))
      .toEqual(["POSTED_ON_WEEKEND"]);
  });
  it("is read-only: the same input gives the same findings", () => {
    const entries = [entry({ total: AED(200_000) })];
    const before = JSON.stringify(entries, (_k, v) =>
      typeof v === "bigint" ? v.toString() : v);
    expect(runJetTests(entries, cfg())).toEqual(runJetTests(entries, cfg()));
    expect(JSON.stringify(entries, (_k, v) =>
      typeof v === "bigint" ? v.toString() : v)).toBe(before);
  });
});

describe("wording", () => {
  it("has the same keys and placeholders in English and Arabic", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    const holes = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN)) {
      expect(holes(AR[k]!)).toEqual(holes(EN[k]!));
    }
    for (const t of Object.values(AR)) expect(t).not.toMatch(/approv/i);
  });
  it("fills the params in both languages", () => {
    const f = { journalId: "e1", number: "JV-1", test: "LARGE_MANUAL" as const,
      code: "LARGE_MANUAL", params: { total: "10000000" } };
    expect(findingText(f, "en")).toBe("Large manual journal of AED 100,000.00");
    expect(findingText(f, "ar")).toContain("AED 100,000.00");
  });
});
