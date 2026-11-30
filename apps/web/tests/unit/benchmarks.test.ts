import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { canImport, canSee } from "../../src/benchmarks/access";
import {
  compaHundredths,
  bandFor,
  pctText,
  placeOf,
  positionTenths,
  ratioText,
  whereIn,
} from "../../src/benchmarks/compa";
import { amountOf, isIsoDay, merged, parseSurvey, plan }
  from "../../src/benchmarks/csv";
import { gapPairs, surveyPeople } from "../../src/benchmarks/gap";
import { BENCHMARKS_INITIAL, SAMPLE_LABEL, bandKey, type Band }
  from "../../src/benchmarks/model";
import { SAMPLE_CSV } from "../../src/benchmarks/sample";
import { reduceBenchmarks, type BenchmarksAction }
  from "../../src/benchmarks/state";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { auditFor } from "../../src/demo/audit-actions";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";

/**
 * Pay benchmarks: the strict survey reader, compa-ratio and position
 * in band (rounding and the edges), the access rule, the reducer, the
 * audit line, the sample file and the pay-gap check that reuses the
 * existing pay-equity analysis.
 */
const d = buildDemoSource().at({});
const seed = d.workforce.seed;
const ctx = { grades: seed.grades.map((g) => g.grade), asOf: seed.asOf };
const HEAD = "grade,job family,min,mid,max,source label,survey date\n";
const row = "5,All,13000,15800,18600,Our survey,2026-09-30";
const as = (role: Role, readOnly = false): DemoState =>
  ({ ...INITIAL, role, readOnly, meId: null, seatGrants: [] });
const go = (s: DemoState, a: BenchmarksAction): DemoState =>
  reduce(s, a as Action);
const sample = (): Band[] => parseSurvey(SAMPLE_CSV, ctx).bands;
const imp = (bands: Band[], mode: "replace" | "append" = "replace",
  sampleFlag = false): BenchmarksAction => ({ type: "bm-import", mode,
  bands, sample: sampleFlag, by: "emp-hr", on: "2026-10-27" });

describe("the survey reader", () => {
  it("reads a clean row into whole fils", () => {
    const r = parseSurvey(HEAD + row, ctx);
    expect(r.errors).toEqual([]);
    expect(r.bands).toHaveLength(1);
    expect(r.bands[0]).toMatchObject({ grade: "5", family: "All",
      min: 1_300_000n, mid: 1_580_000n, max: 1_860_000n,
      source: "Our survey", date: "2026-09-30" });
    expect(typeof r.bands[0]!.min).toBe("bigint");
  });

  it("reads quotes, commas inside fields and thousands separators", () => {
    const r = parseSurvey(HEAD + '5C,"Retail, branches and ""kiosks""",' +
      '"13,000.50","15,800","18,600.00","Survey, 2026 (ours)",2026-09-30',
    ctx);
    expect(r.errors).toEqual([]);
    expect(r.bands[0]).toMatchObject({ grade: "5C",
      family: 'Retail, branches and "kiosks"', min: 1_300_050n,
      source: "Survey, 2026 (ours)" });
  });

  it("drops a byte order mark, reads CRLF, tabs and header aliases", () => {
    const bom = String.fromCharCode(0xfeff);
    expect(parseSurvey(bom + HEAD.replace(/\n/, "\r\n") + row, ctx).errors)
      .toEqual([]);
    const tab = "Grade\tFamily\tMin\tMid\tMax\tSource\tDate\n" +
      "5\tAll\t13,000\t15,800\t18,600\tOurs\t2026-09-30";
    expect(parseSurvey(tab, ctx).bands).toHaveLength(1);
  });

  it("reads Arabic-Indic digits and an AED prefix", () => {
    expect(amountOf("١٣٬٠٠٠")).toBe(1_300_000n);
    expect(amountOf("AED 13,000.5")).toBe(1_300_050n);
    expect(amountOf("13000.555")).toBeNull();
    expect(amountOf("-5")).toBeNull();
    expect(amountOf("0")).toBeNull();
    expect(amountOf("1e3")).toBeNull();
    expect(amountOf("")).toBeNull();
  });

  it("lists every bad row with its line and column", () => {
    const r = parseSurvey(HEAD + [
      "5,All,13000,15800,18600,Ours,2026-09-30",
      "99,All,1,2,3,Ours,2026-09-30",
      "x,All,1,2,3,Ours,2026-09-30",
      "5,All,abc,2,3,Ours,2026-09-30",
      "5,Sales,300,200,100,Ours,2026-09-30",
      "5,Ops,1,2,3,,2026-09-30",
      "5,Ops,1,2,3,Ours,2026-02-30",
      "5,Ops,1,2,3,Ours,2027-01-01",
      "5,All,1,2,3,Ours,2026-09-30",
      "5,All,1,2",
    ].join("\n"), ctx);
    expect(r.bands).toHaveLength(1);
    expect(r.errors.map((e) => [e.line, e.code])).toEqual([
      [3, "grade-ladder"], [4, "grade"], [5, "amount"], [6, "order"],
      [7, "source"], [8, "date"], [9, "date-future"], [10, "dup"],
      [11, "cols"]]);
    expect(r.errors.find((e) => e.code === "amount")?.col).toBe("min");
  });

  it("refuses an empty paste, a wrong header and too many rows", () => {
    expect(parseSurvey("   ", ctx).errors[0]?.code).toBe("empty");
    expect(parseSurvey(HEAD, ctx).errors[0]?.code).toBe("empty");
    expect(parseSurvey("a,b,c\n1,2,3", ctx).errors[0]?.code)
      .toBe("header");
    const many = HEAD + Array.from({ length: 501 }, (_, i) =>
      `5,F${String(i)},1,2,3,Ours,2026-09-30`).join("\n");
    expect(parseSurvey(many, ctx).errors[0]?.code).toBe("too-many");
  });

  it("needs min below max and min <= mid <= max", () => {
    const bad = (m: string, mid: string, x: string): string | undefined =>
      parseSurvey(`${HEAD}5,All,${m},${mid},${x},Ours,2026-09-30`, ctx)
        .errors[0]?.code;
    expect(bad("100", "100", "100")).toBe("order");
    expect(bad("100", "90", "120")).toBe("order");
    expect(bad("100", "130", "120")).toBe("order");
    expect(bad("100", "100", "120")).toBeUndefined();
    expect(bad("100", "120", "120")).toBeUndefined();
  });

  it("checks real calendar days", () => {
    expect(isIsoDay("2024-02-29")).toBe(true);
    expect(isIsoDay("2026-02-29")).toBe(false);
    expect(isIsoDay("2026-13-01")).toBe(false);
    expect(isIsoDay("26-01-01")).toBe(false);
  });

  it("plans and merges replace and append", () => {
    const a = parseSurvey(HEAD + row, ctx).bands;
    const b2 = parseSurvey(HEAD + row + "\n6,All,1,2,3,Ours,2026-09-30",
      ctx).bands;
    expect(plan(a, b2, "append")).toEqual({ added: 1, updated: 1,
      dropped: 0 });
    expect(plan(a, b2, "replace")).toEqual({ added: 2, updated: 0,
      dropped: 1 });
    expect(merged(a, b2, "append").map(bandKey)).toEqual(["5|all", "6|all"]);
    expect(merged(a, b2, "replace")).toHaveLength(2);
  });
});

describe("compa-ratio and position in band", () => {
  it("rounds the compa-ratio once, half up, to hundredths", () => {
    expect(compaHundredths(fils(1_000_000n), fils(1_000_000n))).toBe(100);
    expect(compaHundredths(fils(1_005_000n), fils(1_000_000n))).toBe(101);
    expect(compaHundredths(fils(1_004_999n), fils(1_000_000n))).toBe(100);
    expect(compaHundredths(fils(990_000n), fils(1_000_000n))).toBe(99);
    expect(ratioText(103)).toBe("1.03");
    expect(ratioText(95)).toBe("0.95");
    expect(ratioText(100)).toBe("1.00");
  });

  it("puts position at 0 on the minimum and 1000 on the maximum", () => {
    const [lo, hi] = [fils(1_000_000n), fils(2_000_000n)];
    expect(positionTenths(lo, lo, hi)).toBe(0);
    expect(positionTenths(hi, lo, hi)).toBe(1000);
    expect(positionTenths(fils(1_500_000n), lo, hi)).toBe(500);
    expect(positionTenths(fils(1_000_500n), lo, hi)).toBe(1);
    expect(pctText(505)).toBe("50.5%");
    expect(pctText(0)).toBe("0.0%");
  });

  it("goes negative below the minimum and over 100 above the maximum", () => {
    const [lo, hi] = [fils(1_000_000n), fils(2_000_000n)];
    expect(positionTenths(fils(900_000n), lo, hi)).toBe(-100);
    expect(positionTenths(fils(2_100_000n), lo, hi)).toBe(1100);
    expect(pctText(-100)).toBe("−10.0%");
    expect(whereIn(fils(999_999n), lo, hi)).toBe("below");
    expect(whereIn(lo, lo, hi)).toBe("within");
    expect(whereIn(hi, lo, hi)).toBe("within");
    expect(whereIn(fils(2_000_001n), lo, hi)).toBe("above");
  });

  it("finds the most specific band and none when nothing fits", () => {
    const bands = sample();
    const teller = seed.people.find((p) => p.gradeCode === "3A" &&
      p.departmentText === "Retail and branches")!;
    expect(bandFor(teller, bands)?.family).toBe("Retail and branches");
    const ops = seed.people.find((p) => p.gradeCode === "3A" &&
      p.departmentText === "Operations")!;
    expect(bandFor(ops, bands)?.family).toBe("All");
    const exact = parseSurvey(`${HEAD}3A,All,1,2,3,Ours,2026-09-30\n` +
      "3,All,4,5,6,Ours,2026-09-30", ctx).bands;
    expect(bandFor(ops, exact)?.grade).toBe("3A");
    expect(bandFor(ops, [])).toBeNull();
    expect(placeOf(ops, [])).toBeNull();
  });

  it("places the demo people: one below, some above, from integers", () => {
    const places = seed.people.map((p) => placeOf(p, sample()));
    expect(places.every((x) => x !== null)).toBe(true);
    expect(places.some((x) => x?.where === "below")).toBe(true);
    expect(places.some((x) => x?.where === "above")).toBe(true);
  });
});

describe("who sees benchmarks", () => {
  it("is HR and the General manager only; the chairman reads", () => {
    const v = (role: Role, readOnly = false) => ({ role, readOnly });
    expect(canSee(v("hr"))).toBe(true);
    expect(canSee(v("gm"))).toBe(true);
    expect(canSee(v("gm", true))).toBe(true);
    for (const r of ["it", "employee", "manager"] as const) {
      expect(canSee(v(r))).toBe(false);
      expect(canImport(v(r))).toBe(false);
    }
    expect(canImport(v("hr"))).toBe(true);
    expect(canImport(v("gm", true))).toBe(false);
  });
});

describe("the reducer and its audit line", () => {
  it("starts empty and imports, appends, replaces and clears", () => {
    expect(INITIAL.benchmarks).toEqual(BENCHMARKS_INITIAL.benchmarks);
    const s1 = go(as("hr"), imp(sample(), "replace", true));
    expect(s1.benchmarks.bands).toHaveLength(12);
    expect(s1.benchmarks.sample).toBe(true);
    expect(s1.benchmarks.log[0]?.kind).toBe("import");
    const one = parseSurvey(HEAD + row, ctx).bands;
    const s2 = go(s1, imp(one, "append"));
    expect(s2.benchmarks.bands).toHaveLength(12);
    expect(s2.benchmarks.sample).toBe(false);
    const s3 = go(s2, imp(one, "replace"));
    expect(s3.benchmarks.bands).toHaveLength(1);
    expect(s3.benchmarks.log.at(-1)?.kind).toBe("replace");
    const s4 = go(s3, { type: "bm-clear", by: "emp-hr", on: "2026-10-27" });
    expect(s4.benchmarks.bands).toEqual([]);
    expect(s4.benchmarks.log.at(-1)?.kind).toBe("clear");
  });

  it("refuses everyone but HR and the General manager", () => {
    for (const role of ["it", "employee", "manager"] as const) {
      expect(go(as(role), imp(sample())).benchmarks.bands).toEqual([]);
    }
    expect(go(as("gm", true), imp(sample())).benchmarks.bands).toEqual([]);
    expect(go(as("gm"), imp(sample())).benchmarks.bands).toHaveLength(12);
  });

  it("refuses unsound bands and a clear of nothing", () => {
    const [a] = sample();
    expect(go(as("hr"), imp([])).benchmarks.bands).toEqual([]);
    expect(go(as("hr"), imp([{ ...a!, min: a!.max, mid: a!.max }]))
      .benchmarks.bands).toEqual([]);
    expect(go(as("hr"), imp([a!, a!])).benchmarks.bands).toEqual([]);
    const s = as("hr");
    expect(reduceBenchmarks(s, { type: "bm-clear", by: "x", on: "y" }))
      .toBe(s);
  });

  it("writes an audit line for import, replace and clear, no amounts", () => {
    const line = (s: DemoState, a: BenchmarksAction) =>
      auditFor(a as Action, s, d);
    const empty = as("hr");
    const first = line(empty, imp(sample(), "replace", true));
    expect(first?.action).toBe("pay.benchmarks-imported");
    expect(first?.summary).toMatch(/not market data/);
    const full = go(empty, imp(sample()));
    expect(line(full, imp(sample(), "replace"))?.action)
      .toBe("pay.benchmarks-replaced");
    expect(line(full, imp(sample(), "append"))?.action)
      .toBe("pay.benchmarks-imported");
    const clr = line(full, { type: "bm-clear", by: "x", on: "2026-10-27" });
    expect(clr?.action).toBe("pay.benchmarks-cleared");
    for (const l of [first, clr]) {
      expect(l?.summary).not.toMatch(/\d{4,}|AED/);
    }
  });
});

describe("the sample file", () => {
  it("is clean, labelled, and not market data", () => {
    const r = parseSurvey(SAMPLE_CSV, ctx);
    expect(r.errors).toEqual([]);
    expect(r.bands).toHaveLength(12);
    expect(r.bands.every((b) => b.source === SAMPLE_LABEL)).toBe(true);
    expect(SAMPLE_LABEL).toBe("Sample data for the demo, not market data");
  });

  it("changes nothing until loaded: the default story has no bands", () => {
    expect(INITIAL.benchmarks.bands).toEqual([]);
    expect(seed.people.map((p) => placeOf(p, INITIAL.benchmarks.bands)))
      .toEqual(seed.people.map(() => null));
  });
});

describe("the pay-gap check reuses the pay-equity analysis", () => {
  it("is the same rows, with the survey midpoint as the yardstick", () => {
    const bands = sample();
    const g = gapPairs(seed.people, bands, seed.asOf);
    expect(g.pairs.map((p) => p.id)).toEqual(["gender", "nationality",
      "tenure-low", "tenure-mid", "tenure-high"]);
    expect(g.matched).toBe(seed.people.length);
    const mine = surveyPeople(seed.people, bands);
    expect(mine).toHaveLength(seed.people.length);
    const p0 = mine[0]!;
    expect(p0.bandMid).toBe(bandFor(seed.people[0]!, bands)!.mid);
    const gender = g.pairs[0]!;
    expect(gender.ladder.group).toBe(gender.survey.group);
    expect(gender.survey.adjustedBps).not.toBeNull();
    expect(gender.survey.adjustedBps).not.toBe(gender.ladder.adjustedBps);
  });

  it("hides a group under five and leaves out people with no band", () => {
    const few = parseSurvey(HEAD + "1,All,3600,4300,5000,Ours,2026-09-30",
      ctx).bands;
    const g = gapPairs(seed.people, few, seed.asOf);
    expect(g.matched).toBeLessThan(5);
    expect(g.pairs.every((p) => p.survey.suppressed)).toBe(true);
    expect(g.pairs.every((p) => p.survey.adjustedBps === null)).toBe(true);
  });
});
