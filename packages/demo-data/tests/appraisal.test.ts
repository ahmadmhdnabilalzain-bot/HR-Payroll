import { describe, expect, it } from "vitest";
import {
  APPR_OPEN,
  APPR_CALIBRATION,
  APPR_TEMPLATES,
  apprFlags,
  apprLate,
  apprMay,
  apprProposals,
  apprSeed,
  apprSpread,
  apprStageNow,
  apprSuggest,
  apprTemplateFor,
  appraisalCycleViews,
  appraisalViews,
  bonusPlan,
  buildDemoCompany,
  type ApprGoal,
} from "../src/index";
import { BANNED_WORDS, SEEDS, asText } from "./wpd-scan";

const goal = (id: string, pct: number, weight = 50): ApprGoal =>
  ({ id, title: id, unit: "%", progressPct: pct, weight,
    status: pct >= 100 ? "done" : pct >= 72 ? "on-track" : "at-risk" });

describe("appraisal templates", () => {
  it("weights add up to 100 and every grade has one template", () => {
    for (const t of APPR_TEMPLATES) {
      expect(t.competencies.reduce((n, c) => n + c.weight, 0)).toBe(100);
    }
    for (let g = 1; g <= 10; g++) {
      expect(apprTemplateFor(g).gradeMin).toBeLessThanOrEqual(g);
    }
  });
});

describe("suggested rating and its basis", () => {
  const t = apprTemplateFor(3);
  const all = (n: number) => Object.fromEntries(
    t.competencies.map((c) => [c.id, n]));
  it("blends goals against pace with competencies by the weights", () => {
    const s = apprSuggest({ goals: [goal("a", 82), goal("b", 82)],
      template: t, competencyRatings: all(4), competencyBy: "manager",
      pace: 82 });
    expect(s.attainmentPct).toBe(100);
    expect(s.goalsScore).toBeCloseTo(4.3, 1);
    expect(s.competencyScore).toBe(4);
    expect(s.rating).toBe(4);
    expect(s.basis.join(" ")).toMatch(/of pace/);
    expect(s.basis.join(" ")).toMatch(/60% goals and 40% competencies/);
  });
  it("a goal far behind pace pulls the rating down", () => {
    const s = apprSuggest({ goals: [goal("a", 40), goal("b", 45)],
      template: t, competencyRatings: all(3), competencyBy: "self",
      pace: 82 });
    expect(s.rating).toBe(2);
  });
  it("says so when there is nothing to judge", () => {
    const s = apprSuggest({ goals: [], template: t,
      competencyRatings: {}, competencyBy: "none", pace: 82 });
    expect(s.rating).toBeNull();
    expect(s.basis).toHaveLength(2);
  });
  it("uses one side alone and says which", () => {
    const s = apprSuggest({ goals: [], template: t,
      competencyRatings: all(5), competencyBy: "manager", pace: 82 });
    expect(s.rating).toBe(5);
    expect(s.basis.join(" ")).toMatch(/competencies alone/);
  });
});

describe("calibration flags", () => {
  const row = (id: string, m: string | null, rating: number,
    suggested: number | null = rating, comment = "Steady.") =>
    ({ reviewId: id, managerId: m, rating, suggested, comment });
  it("flags a manager much harsher or softer than the rest", () => {
    const rows = [row("1", "m1", 2), row("2", "m1", 2), row("3", "m2", 3),
      row("4", "m2", 3), row("5", "m3", 3), row("6", "m3", 3),
      row("7", "m4", 3), row("8", "m4", 3)];
    const f = apprFlags(rows);
    expect(f.filter((x) => x.kind === "manager-harsh")
      .map((x) => x.reviewId)).toEqual(["1", "2"]);
    expect(f.some((x) => x.kind === "manager-soft")).toBe(false);
  });
  it("does not flag a manager with one person or a small gap", () => {
    expect(apprFlags([row("1", "m1", 1), row("2", "m2", 3),
      row("3", "m2", 3), row("4", "m3", 3), row("5", "m3", 3)]))
      .toEqual([]);
    expect(apprFlags([row("1", "m1", 3), row("2", "m1", 4),
      row("3", "m2", 3), row("4", "m2", 3)])).toEqual([]);
  });
  it("flags a rating with no comment and one against the KPIs", () => {
    const f = apprFlags([row("1", "m1", 3, 3, "  "),
      row("2", "m1", 5, 3), row("3", "m1", 4, 3)]);
    expect(f.map((x) => `${x.reviewId}:${x.kind}`).sort())
      .toEqual(["1:no-comment", "2:against-kpi"]);
  });
  it("the spread is held against the target curve", () => {
    const s = apprSpread([3, 3, 4, 5]);
    expect(s.map((x) => x.count)).toEqual([0, 0, 2, 1, 1]);
    expect(s.reduce((n, x) => n + x.targetPct, 0)).toBe(100);
  });
});

describe("stage locks", () => {
  const c = { stage: "self" as const, locked: false, selfSubmitted: true,
    managerSubmitted: false };
  it("a draft cycle allows nothing", () => {
    expect(apprMay("self-edit", { ...c, stage: "draft" }).ok).toBe(false);
  });
  it("the self review closes once the manager has sent a review", () => {
    expect(apprMay("self-edit", c).ok).toBe(true);
    expect(apprMay("self-edit", { ...c, managerSubmitted: true }).ok)
      .toBe(false);
    expect(apprMay("self-edit", { ...c, stage: "calibration" }).ok)
      .toBe(false);
  });
  it("a manager may start early, or at the manager stage", () => {
    expect(apprMay("manager-edit", c).ok).toBe(true);
    expect(apprMay("manager-edit", { ...c, selfSubmitted: false }).ok)
      .toBe(false);
    expect(apprMay("manager-edit", { ...c, selfSubmitted: false,
      stage: "manager" }).ok).toBe(true);
  });
  it("ratings move only while calibration is open and unlocked", () => {
    const cal = { ...c, stage: "calibration" as const };
    expect(apprMay("calibrate", cal).ok).toBe(true);
    expect(apprMay("calibrate", { ...cal, locked: true }).ok).toBe(false);
    expect(apprMay("calibrate", c).ok).toBe(false);
  });
  it("sign-off needs the lock; results show only once shared", () => {
    const so = { ...c, stage: "signoff" as const, locked: true };
    expect(apprMay("sign-off", so).ok).toBe(true);
    expect(apprMay("sign-off", { ...so, locked: false }).ok).toBe(false);
    expect(apprMay("see-result", so).ok).toBe(false);
    expect(apprMay("see-result", { ...so, stage: "shared" }).ok)
      .toBe(true);
    expect(apprMay("acknowledge", { ...so, stage: "shared" }).ok)
      .toBe(true);
  });
  it("the calendar opens calibration but never locks or shares", () => {
    const d = { opens: "2026-10-01", selfDue: "2026-11-13",
      managerDue: "2026-12-04", calibrationDue: "2026-12-11",
      signoffDue: "2026-12-16", sharedOn: "2026-12-18" };
    const cy = { published: true, stage: "self" as const, dates: d };
    expect(apprStageNow(cy, "2026-10-27")).toBe("self");
    expect(apprStageNow(cy, "2026-11-20")).toBe("manager");
    expect(apprStageNow(cy, "2027-03-01")).toBe("calibration");
    expect(apprStageNow({ ...cy, stage: "signoff" }, "2026-11-20"))
      .toBe("signoff");
    expect(apprStageNow({ ...cy, published: false }, "2026-11-20"))
      .toBe("draft");
  });
});

describe("who is late", () => {
  const d = { opens: "2026-10-01", selfDue: "2026-11-13",
    managerDue: "2026-12-04", calibrationDue: "2026-12-11",
    signoffDue: "2026-12-16", sharedOn: "2026-12-18" };
  const rows = [
    { reviewId: "r1", employeeId: "e1", managerId: "m1",
      selfSubmitted: false, managerSubmitted: false },
    { reviewId: "r2", employeeId: "e2", managerId: "m1",
      selfSubmitted: true, managerSubmitted: false }];
  it("nobody is late before the day after the due date", () => {
    expect(apprLate(d, "self", rows, "2026-11-13", "hr", "gm")).toEqual([]);
  });
  it("a self review is the person's, escalated to the manager", () => {
    const l = apprLate(d, "self", rows, "2026-11-15", "hr", "gm");
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ kind: "self", ownerId: "e1",
      escalateTo: "m1", daysLate: 2 });
  });
  it("a manager review is the manager's, escalated to HR", () => {
    const l = apprLate(d, "manager", rows, "2026-12-05", "hr", "gm");
    expect(l.filter((x) => x.kind === "manager").map((x) => x.ownerId))
      .toEqual(["m1", "m1"]);
    expect(l.find((x) => x.kind === "manager")?.escalateTo).toBe("hr");
  });
  it("calibration is HR's and sign-off the General manager's", () => {
    const cal = apprLate(d, "calibration", [], "2026-12-12", "hr", "gm");
    expect(cal[0]).toMatchObject({ kind: "calibration", ownerId: "hr" });
    const so = apprLate(d, "signoff", [], "2026-12-17", "hr", "gm");
    expect(so[0]).toMatchObject({ kind: "signoff", ownerId: "gm" });
  });
});

describe("proposals are proposals", () => {
  const base = { history: [] as number[], grade: 5, joinedOn: "2020-01-01",
    onProbation: false, day: "2026-10-27" };
  it("a rating of 5 proposes a grade and a pay review", () => {
    const p = apprProposals({ ...base, rating: 5 });
    expect(p.map((x) => x.kind)).toEqual(["grade", "pay"]);
    expect(p[1]!.steps).toBe(3);
  });
  it("no grade step for a new joiner or the top grade", () => {
    expect(apprProposals({ ...base, rating: 5, joinedOn: "2026-05-01" })
      .map((x) => x.kind)).toEqual(["pay"]);
    expect(apprProposals({ ...base, rating: 5, grade: 10 })
      .map((x) => x.kind)).toEqual(["pay"]);
  });
  it("a low rating proposes a development plan, no pay", () => {
    expect(apprProposals({ ...base, rating: 2 }).map((x) => x.kind))
      .toEqual(["development"]);
  });
  it("probation gets an outcome proposal only", () => {
    expect(apprProposals({ ...base, rating: 4, onProbation: true })
      .map((x) => x.title)).toEqual(["Confirm employment after probation"]);
    expect(apprProposals({ ...base, rating: 2, onProbation: true })[0]!
      .title).toBe("Extend probation");
  });
});

describe("the seed matches what Home says", () => {
  const each = (fn: (c: ReturnType<typeof buildDemoCompany>) => void) =>
    SEEDS.forEach((s) => fn(buildDemoCompany(s)));
  it("Annual 2026: self reviews in equal wp2's count", () => each((c) => {
    const seed = apprSeed(c);
    const cy = appraisalCycleViews(c).find((x) => x.id === APPR_OPEN)!;
    const mine = seed.reviews.filter((r) => r.cycleId === APPR_OPEN);
    expect(mine).toHaveLength(cy.eligible);
    expect(mine.filter((r) => r.self !== null)).toHaveLength(cy.selfDone);
    expect(mine.filter((r) => r.final !== null)).toHaveLength(0);
  }));
  it("manager reviews exist only where the self review is in", () =>
    each((c) => {
      for (const r of apprSeed(c).reviews.filter((x) =>
        x.cycleId === APPR_OPEN)) {
        if (r.manager !== null || r.managerDraft !== null) {
          expect(r.self).not.toBeNull();
        }
      }
    }));
  it("closed cycles keep wp2's ratings; the seed changes nothing", () =>
    each((c) => {
      const before = asText([appraisalViews(c), bonusPlan(c)]);
      const seed = apprSeed(c);
      expect(asText([appraisalViews(c), bonusPlan(c)])).toBe(before);
      for (const r of seed.reviews.filter((x) => x.final !== null)) {
        const a = appraisalViews(c, { cycleId: r.cycleId,
          employeeId: r.employeeId })[0]!;
        expect(r.final!.rating).toBe(a.rating);
      }
    }));
  it("the calibration cycle is complete and carries something to find",
    () => each((c) => {
      const rows = apprSeed(c).reviews.filter((r) =>
        r.cycleId === APPR_CALIBRATION);
      expect(rows.length).toBeGreaterThanOrEqual(12);
      expect(rows.every((r) => r.manager?.rating != null)).toBe(true);
      const kinds = new Set(apprFlags(rows.map((r) => ({ reviewId: r.id,
        managerId: r.managerId, rating: r.manager!.rating!,
        suggested: null, comment: r.manager!.comment }))).map((f) =>
        f.kind));
      expect(kinds.has("no-comment")).toBe(true);
      expect(kinds.has("manager-harsh")).toBe(true);
    }));
  it("uses no word the product avoids", () => each((c) => {
    expect(asText(apprSeed(c))).not.toMatch(BANNED_WORDS);
  }));
});
