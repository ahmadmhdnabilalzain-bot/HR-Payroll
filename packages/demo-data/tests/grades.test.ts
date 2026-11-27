import { describe, expect, it } from "vitest";
import {
  buildDemoCompany,
  gradeBands,
  gradeLadder,
  headline,
  jobCatalogue,
  orgChart,
  personGrade,
  personKpis,
  reportingLineOf,
  reportsTo,
  roleProfile,
  roleProfiles,
  startingGrades,
  stepOf,
} from "../src/index";
import { BASIC_STEP, GRADE_BASIC } from "../src/roster-data";

const c = buildDemoCompany();
const byJob = (k: string) => c.employees.find((e) => e.jobKey === k)!;

describe("the grade ladder", () => {
  it("keeps the roster's ten grades and their bands", () => {
    const ladder = gradeLadder(c);
    const bands = gradeBands(c);
    expect(ladder.map((g) => g.grade)).toEqual(bands.map((b) => b.grade));
    ladder.forEach((g, i) => {
      expect(g.basicMin).toBe(bands[i]!.basicMin);
      expect(g.basicMax).toBe(bands[i]!.basicMax);
      expect(g.headcount).toBe(bands[i]!.headcount);
      expect(g.code).toBe(`G${g.grade}`);
    });
    expect(ladder.reduce((n, g) => n + g.headcount, 0))
      .toBe(c.employees.length);
  });

  it("cuts each band into A, B and C with no gap or overlap", () => {
    for (const g of gradeLadder(c)) {
      const [a, b, cc] = g.subGrades;
      expect(g.subGrades.map((s) => s.code))
        .toEqual([`${g.grade}A`, `${g.grade}B`, `${g.grade}C`]);
      expect(a!.basicMin).toBe(g.basicMin);
      expect(cc!.basicMax).toBe(g.basicMax);
      expect(BigInt(b!.basicMin) - BigInt(a!.basicMax)).toBe(BASIC_STEP);
      expect(BigInt(cc!.basicMin) - BigInt(b!.basicMax)).toBe(BASIC_STEP);
    }
  });

  it("gives every person a grade code whose band holds their pay", () => {
    const ladder = gradeLadder(c);
    for (const e of c.employees) {
      const step = stepOf(e);
      expect(Number.isInteger(step)).toBe(true);
      expect(step).toBeGreaterThanOrEqual(0);
      expect(step).toBeLessThanOrEqual(8);
      const pg = personGrade(c, e.id)!;
      expect(pg.grade).toBe(e.grade);
      expect(pg.code).toMatch(/^(10|[1-9])[ABC]$/);
      const sub = ladder.find((g) => g.grade === e.grade)!.subGrades
        .find((s) => s.code === pg.code)!;
      expect(BigInt(e.basicMonthly) >= BigInt(sub.basicMin)).toBe(true);
      expect(BigInt(e.basicMonthly) <= BigInt(sub.basicMax)).toBe(true);
      expect(pg.text).toBe(`Grade ${pg.code}, ${pg.levelName}`);
    }
    expect(personGrade(c, "")).toBeNull();
    expect(personGrade(c, "emp-999")).toBeNull();
  });

  it("is the same on every build (no randomness)", () => {
    const again = buildDemoCompany();
    expect(c.employees.map((e) => personGrade(c, e.id)!.code))
      .toEqual(again.employees.map((e) => personGrade(again, e.id)!.code));
  });

  it("leaves the headline numbers as they were", () => {
    expect(GRADE_BASIC[1]).toBe(450000n);
    expect(headline(c)).toEqual(headline(buildDemoCompany()));
  });
});

describe("starting grades", () => {
  it("start each job at its lowest held grade, sub-grade A", () => {
    const starts = startingGrades(c);
    expect(starts).toHaveLength(jobCatalogue(c).length);
    for (const s of starts) {
      const holders = c.employees.filter((e) => e.jobKey === s.jobKey);
      expect(holders.every((e) => e.grade >= s.grade)).toBe(true);
      expect(s.code).toBe(`${s.grade}A`);
    }
    const of = (k: string) => starts.find((s) => s.jobKey === k)!.code;
    expect(of("payments-officer")).toBe("3A");
    expect(of("relationship-manager")).toBe("7A");
    expect(of("teller")).toBe("1A");
  });
});

describe("reports to", () => {
  it("follows the org chart's line", () => {
    for (const e of c.employees.filter((x) => x.leavingDate === null)) {
      const r = reportsTo(c, e.id)!;
      const line = reportingLineOf(c, e.id)[0];
      expect(r.manager?.employeeId ?? null).toBe(line?.employeeId ?? null);
    }
    const gm = byJob("general-manager");
    const r = reportsTo(c, gm.id)!;
    expect(r.manager).toBeNull();
    expect(r.managerText).toBe("Board chair (outside the company)");
    expect(r.directReportIds).toEqual(orgChart(c).children
      .map((k) => k.employeeId).sort().filter((id) =>
        r.directReportIds.includes(id)));
    expect(r.directReportIds).toHaveLength(orgChart(c).children.length);
  });

  it("names a dotted line only for the three roles that have one", () => {
    const dotted = c.employees.filter((e) =>
      reportsTo(c, e.id)!.dotted !== null).map((e) => e.jobKey).sort();
    expect(dotted).toEqual(["aml-analyst", "hr-officer",
      "systems-engineer"]);
    const aml = reportsTo(c, byJob("aml-analyst").id)!;
    expect(aml.dotted!.title).toBe("Credit and risk manager");
    expect(aml.dotted!.employeeId).not.toBe(aml.manager!.employeeId);
  });

  it("is null for an id not on the roster", () => {
    expect(reportsTo(c, "nobody")).toBeNull();
  });
});

describe("role profiles", () => {
  it("describe every job in use, with its KPIs and grades", () => {
    const ps = roleProfiles(c);
    expect(ps).toHaveLength(jobCatalogue(c).length);
    for (const p of ps) {
      expect(p.purpose.length).toBeGreaterThan(10);
      expect(p.responsibilities.length).toBe(3);
      expect(p.kpis.length).toBeGreaterThan(0);
      expect(p.gradeRange).toMatch(/^Grades \d+A to \d+C$/);
      expect(p.holderIds.length).toBeGreaterThan(0);
    }
    expect(roleProfile(c, "general-manager")!.reportsToText)
      .toBe("The board");
    expect(roleProfile(c, "teller")!.reportsToText).toBe("Branch manager");
    expect(roleProfile(c, "no-such-job")).toBeNull();
  });

  it("uses British spelling and makes no compliance claim", () => {
    const text = JSON.stringify(roleProfiles(c)) +
      JSON.stringify(gradeLadder(c).map((g) => g.summary));
    expect(text).not.toMatch(/organization|color\b|complian(t|ce with)/i);
  });
});

describe("a person's KPIs", () => {
  it("puts the worst goal in words", () => {
    const states = new Set<string>();
    for (const e of c.employees) {
      const k = personKpis(c, e.id);
      states.add(k.state);
      if (k.goals.length === 0) {
        expect(k.state).toBe("none");
        expect(k.stateText).toBe("No KPIs set yet");
        continue;
      }
      const has = (s: string) => k.goals.some((g) => g.state === s);
      expect(k.state).toBe(has("behind") ? "behind" : has("at-risk")
        ? "at-risk" : "on-track");
      expect(k.goals.every((g) => g.kind !== "department")).toBe(true);
      for (const g of k.goals) {
        if (g.status === "done") expect(g.state).toBe("done");
        if (g.status === "on-track") expect(g.state).toBe("on-track");
        if (g.status === "at-risk") {
          expect(["at-risk", "behind"]).toContain(g.state);
        }
      }
    }
    expect([...states].sort()).toEqual(["at-risk", "behind", "none",
      "on-track"]);
  });
});
