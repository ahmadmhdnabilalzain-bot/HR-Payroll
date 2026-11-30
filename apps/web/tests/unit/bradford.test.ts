import { describe, expect, it } from "vitest";
import { bandOf, bradford, cleanBands, spellsOf, windowStart,
  type BradfordItem } from "../../src/absence/bradford";
import { parseBands } from "../../src/absence/Bradford";
import { bradfordFor, bradfordSettings, overBand }
  from "../../src/absence/bradfordView";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";

const AS_OF = "2026-10-27";
const sick = (start: string, end = start): BradfordItem =>
  ({ start, end, kind: "sick" });

describe("the Bradford score, S x S x D", () => {
  it("is 0 with no absence", () => {
    const r = bradford([], AS_OF);
    expect([r.s, r.d, r.score]).toEqual([0, 0, 0]);
  });
  it("one spell of 10 days is 10, ten spells of 1 day is 1000", () => {
    // Mon 5 Oct to Fri 16 Oct is ten working days across a weekend.
    expect(bradford([sick("2026-10-05", "2026-10-16")], AS_OF).score)
      .toBe(1 * 1 * 10);
    const ten = ["2026-08-03", "2026-08-10", "2026-08-17", "2026-08-24",
      "2026-08-31", "2026-09-07", "2026-09-14", "2026-09-21",
      "2026-09-28", "2026-10-05"].map((d) => sick(d));
    expect(bradford(ten, AS_OF).score).toBe(10 * 10 * 10);
  });
  it("counts three single days as 3 x 3 x 3 = 27", () => {
    const r = bradford([sick("2026-09-01"), sick("2026-09-15"),
      sick("2026-10-01")], AS_OF);
    expect([r.s, r.d, r.score]).toEqual([3, 3, 27]);
  });
  it("joins records with only a weekend between them", () => {
    // Friday 2 and Monday 5 October: one spell of two working days.
    const r = bradford([sick("2026-10-02"), sick("2026-10-05")], AS_OF);
    expect([r.s, r.d]).toEqual([1, 2]);
  });
  it("keeps records apart when a working day lies between", () => {
    const r = bradford([sick("2026-10-01"), sick("2026-10-05")], AS_OF);
    expect(r.s).toBe(2);
  });
  it("counts an overlapped day once", () => {
    const r = bradford([sick("2026-10-05", "2026-10-07"),
      sick("2026-10-06", "2026-10-08")], AS_OF);
    expect([r.s, r.d]).toEqual([1, 4]);
  });
  it("ignores a weekend-only record and an inverted one", () => {
    const r = bradford([sick("2026-10-03", "2026-10-04"),
      sick("2026-10-09", "2026-10-05")], AS_OF);
    expect(r.s).toBe(0);
  });
  it("counts sick and unauthorised, never planned leave", () => {
    const r = bradford([sick("2026-10-05"),
      { start: "2026-10-12", end: "2026-10-12", kind: "unauthorised" },
      { start: "2026-10-13", end: "2026-10-14", kind: "annual" },
      { start: "2026-10-15", end: "2026-10-15", kind: "maternity" }],
    AS_OF);
    expect([r.s, r.d]).toEqual([2, 2]);
  });
  it("is a rolling 52 weeks that ends on the date given", () => {
    expect(windowStart(AS_OF)).toBe("2025-10-29");
    // 28 Oct 2025 is just outside; 29 Oct 2025 is the first day inside.
    expect(bradford([sick("2025-10-28")], AS_OF).score).toBe(0);
    expect(bradford([sick("2025-10-29")], AS_OF).score).toBe(1);
    // A day after the end date is not counted yet.
    expect(bradford([sick("2026-10-28")], AS_OF).score).toBe(0);
    expect(bradford([sick("2026-10-27")], AS_OF).score).toBe(1);
  });
  it("clips a spell that starts before the window", () => {
    const s = spellsOf([sick("2025-10-27", "2025-10-31")], "2025-10-29",
      AS_OF);
    expect(s).toEqual([{ start: "2025-10-29", end: "2025-10-31",
      days: 3, kinds: ["sick"] }]);
  });
  it("gives the spells it counted, oldest first, with their days", () => {
    const r = bradford([sick("2026-10-05", "2026-10-06"),
      sick("2026-09-01")], AS_OF);
    expect(r.spells.map((x) => [x.start, x.days]))
      .toEqual([["2026-09-01", 1], ["2026-10-05", 2]]);
    expect(r.score).toBe(2 * 2 * 3);
  });
});

describe("trigger bands", () => {
  it("cleans, sorts and falls back to the default", () => {
    expect(cleanBands([125, 51, 51, 0, 2.5, -4])).toEqual([51, 125]);
    expect(cleanBands([])).toEqual([51, 125, 201, 401]);
    expect(cleanBands(undefined)).toEqual([51, 125, 201, 401]);
    expect(cleanBands([1, 2, 3, 4, 5, 6, 7])).toHaveLength(6);
  });
  it("puts a score in a band at the edge", () => {
    const bands = [51, 125, 201, 401];
    expect([0, 50, 51, 124, 125, 400, 401, 5000]
      .map((n) => bandOf(n, bands))).toEqual([0, 0, 1, 1, 2, 3, 4, 4]);
  });
  it("reads the bands HR types, and refuses what is not a number", () => {
    expect(parseBands("125, 51 201")).toEqual([51, 125, 201]);
    expect(parseBands("")).toBeNull();
    expect(parseBands("51, abc")).toBeNull();
    expect(parseBands("0, 5")).toBeNull();
    expect(parseBands("2.5")).toBeNull();
  });
});

describe("in the demo", () => {
  const d = buildDemoSource().at({});
  const step = (s: DemoState, a: Parameters<typeof reduce>[1]): DemoState =>
    reduce(s, a);
  const rec = (s: DemoState, start: string): DemoState => step(s, {
    type: "absence-record", draft: { employeeId: "emp-020", kind: "sick",
      startDate: start, endDate: start, days: 1, reason: "", origin: "hr",
      noShowKey: null, proofNeeded: false, recordedBy: "emp-001",
      role: "hr", recordedOn: AS_OF } });

  it("is off in the untouched story", () => {
    expect(bradfordSettings(INITIAL).on).toBe(false);
  });
  it("counts a record HR made, and not one taken back", () => {
    let s = INITIAL;
    for (const day of ["2026-09-01", "2026-09-15", "2026-10-01"]) {
      s = rec(s, day);
    }
    const before = bradfordFor(d, INITIAL, "emp-020").score;
    expect(bradfordFor(d, s, "emp-020").score).toBeGreaterThan(before);
    const first = s.absences.at(-1)!;
    const back = step(s, { type: "absence-void", id: first.id });
    expect(bradfordFor(d, back, "emp-020").score)
      .toBeLessThan(bradfordFor(d, s, "emp-020").score);
  });
  it("lists people over the first band, and no one when bands are high",
    () => {
      let s = INITIAL;
      for (let i = 0; i < 8; i++) {
        s = rec(s, `2026-0${i < 4 ? 6 : 7}-${String(1 + (i % 4) * 7)
          .padStart(2, "0")}`);
      }
      s = step(s, { type: "absence-settings", settings: {
        bradfordOn: true, bradfordBands: [51, 125] } });
      expect(overBand(d, s).map((f) => f.employeeId)).toContain("emp-020");
      const high = step(s, { type: "absence-settings", settings: {
        bradfordBands: [999999] } });
      expect(overBand(d, high)).toEqual([]);
    });
});
