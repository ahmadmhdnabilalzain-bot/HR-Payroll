import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  bandOf,
  bandShift,
  contributionExposure,
  countFacts,
  evalLarge,
  evalMid,
  gapOf,
  gccShare,
  hiresNeeded,
  largeTargetAt,
  passesWage,
  requiredPosts,
  type PersonFacts,
} from "../src/emiratisation/rules-calc";

function person(id: string, over: Partial<PersonFacts> = {}): PersonFacts {
  return { id, group: "emirati", skilled: true, basicFils: 700000n,
    totalFils: 900000n, permit: "yes", wps: "yes", pension: "yes",
    joinedOn: "2020-01-01", ...over };
}
const many = (n: number, over: Partial<PersonFacts> = {}) =>
  Array.from({ length: n }, (_, i) => person(`p${String(i)}`, over));

describe("band by headcount", () => {
  it("splits at 19, 20, 49 and 50", () => {
    expect([19, 20, 49, 50, 0].map(bandOf))
      .toEqual(["under20", "mid", "mid", "large", "under20"]);
  });
  it("dropping from 50 to 49 is a band shift to report", () => {
    expect(bandShift(50, 1)).toEqual({ from: "large", to: "mid" });
    expect(bandShift(51, 1)).toBeNull();
    expect(bandShift(20, 1)).toEqual({ from: "mid", to: "under20" });
  });
});

describe("the 50-plus target by date", () => {
  it("is 10% by 31 Dec 2026 on any day of 2026", () => {
    for (const d of ["2026-01-01", "2026-10-27", "2026-12-31"]) {
      const t = largeTargetAt(d);
      expect(t).toMatchObject({ kind: "target", bps: 1000,
        by: "2026-12-31" });
    }
  });
  it("is no official target after 2026, never carried forward", () => {
    for (const d of ["2027-01-01", "2028-06-30", "2040-01-01"]) {
      const t = largeTargetAt(d);
      expect(t.kind).toBe("none-after-end");
      expect("bps" in t).toBe(false);
      expect(t.kind === "none-after-end" && t.message)
        .toMatch(/No official target after 2026/);
    }
  });
  it("shows no earlier step: only the end-2026 figure is stated", () => {
    expect(largeTargetAt("2025-12-31").kind).toBe("no-figure");
  });
});

describe("required posts, gap and hires", () => {
  it("rounds required posts up", () => {
    expect(requiredPosts(55, 1000)).toBe(6);
    expect(requiredPosts(50, 1000)).toBe(5);
    expect(requiredPosts(51, 1000)).toBe(6);
  });
  it("has nothing to hire with zero skilled posts", () => {
    expect(requiredPosts(0, 1000)).toBe(0);
    expect(gapOf(0, 0, 1000)).toBe(0);
    expect(hiresNeeded(0, 0, 1000)).toBe(0);
  });
  it("hires N more for a worked case", () => {
    // 40 skilled posts, 2 Emiratis, target 10%: 3 hires -> 5 of 43.
    expect(hiresNeeded(40, 2, 1000)).toBe(3);
    expect(gapOf(43, 5, 1000)).toBe(0);
    expect(gapOf(42, 4, 1000)).toBe(1);
  });
  it("refuses a target that is not a share below 100%", () => {
    expect(hiresNeeded(10, 0, 10000)).toBeNull();
    expect(hiresNeeded(10, 0, -1)).toBeNull();
    expect(hiresNeeded(10, 0, 12.5)).toBeNull();
  });
  it("a met target needs nobody", () => {
    expect(hiresNeeded(40, 4, 1000)).toBe(0);
    expect(hiresNeeded(40, 30, 1000)).toBe(0);
  });

  it("property: hire N makes the gap zero, N is the fewest, never < 0",
    () => {
      fc.assert(fc.property(fc.integer({ min: 0, max: 400 }),
        fc.integer({ min: 0, max: 400 }), fc.integer({ min: 0, max: 9999 }),
        (base, have0, bps) => {
          const have = Math.min(have0, base);
          const n = hiresNeeded(base, have, bps)!;
          expect(n).toBeGreaterThanOrEqual(0);
          expect(gapOf(base + n, have + n, bps)).toBe(0);
          if (n > 0) {
            expect(gapOf(base + n - 1, have + n - 1, bps))
              .toBeGreaterThan(0);
          }
          expect(gapOf(base, have, bps)).toBeGreaterThanOrEqual(0);
        }));
    });

  it("property: the gap and required posts are never negative", () => {
    fc.assert(fc.property(fc.integer({ min: -5, max: 500 }),
      fc.integer({ min: -5, max: 500 }),
      fc.integer({ min: -100, max: 20000 }),
      (b, h, t) => {
        expect(requiredPosts(b, t)).toBeGreaterThanOrEqual(0);
        expect(gapOf(b, h, t)).toBeGreaterThanOrEqual(0);
      }));
  });
});

describe("counts: plain and strict", () => {
  const day = "2026-10-27";
  it("counts skilled posts, Emiratis and GCC apart", () => {
    const ps = [...many(3), ...many(2, { group: "gcc" }),
      ...many(4, { group: "other" }), person("u", { skilled: null }),
      person("n", { skilled: false })];
    const c = countFacts(ps, day);
    expect(c).toMatchObject({ skilledPosts: 9, skilledUnset: 1, gcc: 2,
      emiratiSkilled: 3, plain: 3, strict: 3 });
  });
  it("GCC nationals are in the posts but never in the count", () => {
    const c = countFacts(many(5, { group: "gcc" }), day);
    expect([c.skilledPosts, c.plain, c.strict]).toEqual([5, 0, 0]);
  });
  it("strict leaves out a person with a recorded no, and lists unknowns",
    () => {
      const ps = [person("a"), person("b", { permit: "no" }),
        person("c", { wps: "unknown" })];
      const c = countFacts(ps, day);
      expect([c.plain, c.strict, c.strictNotRecorded]).toEqual([3, 1, 1]);
    });
  it("applies the AED 6,000 test only from 1 Jul 2026", () => {
    const low = person("l", { basicFils: 400000n, totalFils: 500000n });
    expect(passesWage(low, "2026-06-30", "total")).toBe(true);
    expect(passesWage(low, "2026-07-01", "total")).toBe(false);
    expect(countFacts([low], "2026-07-01").wageFailed).toBe(1);
    expect(countFacts([low], "2026-06-30").plain).toBe(1);
  });
  it("basis unknown: basic under and total over is borderline", () => {
    const b = person("b", { basicFils: 450000n, totalFils: 650000n });
    const c = countFacts([b], day);
    expect([c.plain, c.plainBorderline, c.wageFailed]).toEqual([0, 1, 0]);
  });
  it("exactly AED 6,000 passes", () => {
    const p = person("x", { basicFils: 600000n, totalFils: 600000n });
    expect(countFacts([p], day).plain).toBe(1);
  });
});

describe("evalLarge", () => {
  it("shows the plain and strict view side by side", () => {
    const ps = [...many(4), ...many(2, { permit: "unknown" }),
      ...many(44, { group: "other" })];
    const e = evalLarge(countFacts(ps, "2026-10-27"), "2026-10-27");
    expect(e.base).toBe(50);
    expect(e.plain).toMatchObject({ have: 6, required: 5, gap: 0,
      hires: 0 });
    expect(e.strict).toMatchObject({ have: 4, required: 5, gap: 1 });
    expect(e.strict.hires).toBe(2);
    expect(e.strict.exposure?.monthlyFils).toBe(1000000n);
  });
  it("gives no figure after 2026", () => {
    const e = evalLarge(countFacts(many(10), "2027-02-01"), "2027-02-01");
    expect(e.plain).toEqual({ have: 10, required: null, gap: null,
      hires: null, exposure: null });
  });
  it("exposure is the stated rate times the gap, with its rules", () => {
    const x = contributionExposure(3);
    expect(x.monthlyFils).toBe(3000000n);
    expect(x.ruleKeys).toContain("emirati.contribution.formula");
    expect(contributionExposure(0).monthlyFils).toBe(0n);
  });
});

describe("evalMid: appointments from 2024", () => {
  const joined = (id: string, on: string) =>
    person(id, { joinedOn: on });
  it("2025 asks for two appointments in all; the count is incremental",
    () => {
      const ps = [joined("a", "2019-02-01"), joined("b", "2024-03-01")];
      const m = evalMid(ps, "2025-06-30");
      expect(m).toMatchObject({ state: "appointments", required: 2,
        made: 1, short: 1 });
      expect(m.shortIfTotal).toBe(0);
      expect(m.exposures).toEqual([]);
    });
  it("2024 asks for one", () => {
    expect(evalMid([joined("a", "2019-02-01")], "2024-11-01"))
      .toMatchObject({ required: 1, made: 0, short: 1 });
  });
  it("none appointed in 2024: the stated 96,000 holds from Jan 2025", () => {
    const m = evalMid([joined("a", "2019-02-01")], "2025-03-01");
    expect(m.exposures).toEqual([{ ruleKey:
      "emirati.contribution.band20.2025Fils", fils: 9600000n,
    from: "2025-01-01" }]);
  });
  it("none appointed in 2025: 108,000 holds from Jan 2026", () => {
    const ps = [joined("a", "2024-05-01")];
    const m = evalMid(ps, "2026-10-27");
    expect(m.state).toBe("maintain");
    expect(m.exposures.map((e) => e.fils)).toEqual([10800000n]);
  });
  it("before 2024 there is no rule and after 2026 nothing is known", () => {
    expect(evalMid([], "2023-12-31").state).toBe("before-regime");
    expect(evalMid([], "2027-01-01").state).toBe("none-after-end");
    expect(evalMid([], "2027-01-01").required).toBeNull();
  });
  it("ignores GCC nationals and people who joined after the day", () => {
    const ps = [person("g", { group: "gcc", joinedOn: "2024-05-01" }),
      joined("f", "2026-12-01")];
    expect(evalMid(ps, "2025-06-30").made).toBe(0);
  });
});

describe("GCC pension share: min(15%, home share)", () => {
  it("pays the home share when it is lower", () => {
    expect(gccShare("QA", "2026-10-27")).toMatchObject({
      homeEmployerBps: 1400, employerBps: 1400, employeeExtraBps: 0 });
    expect(gccShare("SA", "2026-10-27").employerBps).toBe(900);
  });
  it("caps at 15% and leaves the difference to the employee", () => {
    const b = gccShare("BH", "2028-02-01");
    expect(b).toMatchObject({ homeEmployerBps: 1700, employerBps: 1500,
      employeeExtraBps: 200 });
  });
  it("2027 Bahrain is a derived convention, kept visible", () => {
    const b = gccShare("BH", "2027-06-01");
    expect(b.ruleKeys[0]).toBe("emirati.gcc.home.BH.employerBps_2027");
    expect(b.employeeExtraBps).toBe(100);
  });
  it("says nothing for a country or day with no row", () => {
    expect(gccShare("BH", "2025-01-01").employerBps).toBeNull();
    expect(gccShare("XX", "2026-01-01").homeEmployerBps).toBeNull();
  });
});
