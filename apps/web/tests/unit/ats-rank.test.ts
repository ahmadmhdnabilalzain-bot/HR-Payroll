import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { waitingCount } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { REQ_SKILLS } from "../../src/demo/data/recruiting-cv";
import type { RankWeights, RecOp } from "../../src/demo/recruiting-state";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { sayIn } from "../../src/recruiting/ats/words";
import { candViews } from "../../src/recruiting/log";
import { explainRank } from "../../src/recruiting/rank/explain";
import { pointsOf, rank, totalText, type RankInput }
  from "../../src/recruiting/rank/rank";
import { cvOf, rankingOf, rankReqs } from "../../src/recruiting/rank/view";
import { DEFAULT_WEIGHTS, weightsOf, weightsProblem }
  from "../../src/recruiting/rank/weights";
import { hiringCount } from "../../src/recruiting/tasks";

/**
 * Ranking by the requisition's weights: the points per criterion, the
 * weighted total, the fixed tie-break, the weights HR and the General
 * Manager set (a log step with its trail line), who sees which
 * requisitions, and the explain drawer's working adding up.
 */
const d = buildDemoData();
const on = d.hiring.asOf;
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const step = (s: DemoState, role: Role, op: RecOp): DemoState =>
  reduce(as(s, role), { type: "rec", op, by: personFor(d, role), role,
    on });
const W: RankWeights = DEFAULT_WEIGHTS;

const input = (id: string, years: number, skills: string[],
  applied = "2026-10-01"): RankInput => ({ id, name: id, appliedIso: applied,
  cv: { years, skills, education: "bachelor" }, interview: null });

describe("points and total", () => {
  it("scores each criterion from 0 to 100 by its rule", () => {
    const p = pointsOf({ ...input("a", 8, ["x", "y"]), interview: 4.1 }, W,
      4);
    expect(p).toEqual({ skills: 50, years: 100, education: 70,
      interview: 82 });
    expect(pointsOf({ ...input("b", 0, []), cv: null }, W, 4)).toEqual({
      skills: 0, years: 0, education: 0, interview: 0 });
  });

  it("adds points times weight, shown as two decimals", () => {
    const [r] = rank([input("a", 5, ["x", "y"])], W, 4);
    // 50x40 + 100x30 + 70x15 + 0x15 = 6050
    expect(r!.total).toBe(6050);
    expect(totalText(r!.total)).toBe("60.50");
    expect(totalText(5)).toBe("0.05");
  });

  it("breaks ties the same way every time", () => {
    const a = input("cand-b", 5, ["x"], "2026-10-02");
    const b = input("cand-a", 5, ["x"], "2026-10-02");
    const c = input("cand-c", 5, ["x"], "2026-09-30");
    const one = rank([a, b, c], W, 4).map((r) => r.input.id);
    const two = rank([c, b, a], W, 4).map((r) => r.input.id);
    expect(one).toEqual(["cand-c", "cand-a", "cand-b"]);
    expect(two).toEqual(one);
    expect(rank([a, b], W, 4).every((r) => r.tied)).toBe(true);
  });

  it("a higher weight on years can change the order", () => {
    const xs = [input("skilled", 1, ["x", "y", "z", "w"]),
      input("long", 10, [])];
    expect(rank(xs, W, 4)[0]!.input.id).toBe("skilled");
    const yearsFirst = { ...W, skills: 10, years: 60 };
    expect(rank(xs, yearsFirst, 4)[0]!.input.id).toBe("long");
  });
});

describe("weights", () => {
  it("defaults add up to 100 and are checked", () => {
    expect(weightsProblem(W)).toBeNull();
    expect(weightsProblem({ ...W, skills: 41 })).toBe("sum");
    expect(weightsProblem({ ...W, skills: 40.5, years: 29.5 }))
      .toBe("whole");
    expect(weightsProblem({ ...W, targetYears: 0 })).toBe("target");
  });

  it("are set per requisition by a log step, with an audit line", () => {
    const to = { ...W, skills: 20, years: 50 };
    const op: RecOp = { kind: "rank-weights", reqKey: "req-002",
      weights: to, before: W };
    const s = step(INITIAL, "gm", op);
    expect(weightsOf(s, "req-002").weights).toEqual(to);
    expect(weightsOf(s, "req-003").weights).toEqual(W);
    const a = auditFor({ type: "rec", op, by: "emp-001", role: "gm", on },
      INITIAL, d)!;
    expect(a.action).toBe("people.ranking-weights");
    expect(a.summary).toContain("skills 20");
    const back = step(s, "gm", { kind: "undo", of: 1 });
    expect(weightsOf(back, "req-002").set).toBeNull();
  });
});

describe("the ranking of a requisition", () => {
  it("lists the open candidates read from their CVs", () => {
    const req = rankReqs(d, as(INITIAL, "hr")).find((r) =>
      r.key === "req-002")!;
    const k = rankingOf(d, as(INITIAL, "hr"), req);
    const ids = k.rows.map((r) => r.input.id);
    expect(ids).toContain("cand-005");
    expect(ids).not.toContain("cand-014");
    expect(k.rows.map((r) => r.place)).toEqual(ids.map((_x, i) => i + 1));
    expect(k.from["cand-005"]).toBe("seeded");
    for (const r of rankReqs(d, as(INITIAL, "hr"))) {
      expect([r.key, r.jobKey in REQ_SKILLS]).toEqual([r.key, true]);
    }
    const totals = k.rows.map((r) => r.total);
    expect([...totals].sort((x, y) => y - x)).toEqual(totals);
  });

  it("uses the fields saved from the CV reader", () => {
    let s = step(INITIAL, "hr", { kind: "cand-add", reqKey: "req-002",
      name: "Karim Nassar", nationality: "OT", email: "", phone: "",
      source: "Job portal", cvFile: "CV Karim.txt", expectation: 1n as never,
      note: "", referrerId: null });
    s = step(s, "hr", { kind: "cv-fields", candId: "rcand-1", years: 11,
      skills: ["CRM"], education: "master" });
    const got = cvOf(s, { id: "rcand-1" }, []);
    expect(got).toEqual({ from: "saved", cv: { years: 11,
      skills: ["CRM"], education: "master" } });
    expect(candViews(d, s).some((c) => c.id === "rcand-1")).toBe(true);
  });

  it("is HR's and the GM's; a manager's own; nobody else's", () => {
    expect(rankReqs(d, as(INITIAL, "hr")).length).toBeGreaterThan(1);
    expect(rankReqs(d, as(INITIAL, "gm")).length)
      .toBe(rankReqs(d, as(INITIAL, "hr")).length);
    const me = personFor(d, "manager");
    expect(rankReqs(d, as(INITIAL, "manager")).every((r) =>
      r.hiringManagerId === me || r.request.raisedById === me)).toBe(true);
    expect(rankReqs(d, as(INITIAL, "it"))).toEqual([]);
    expect(rankReqs(d, as(INITIAL, "employee"))).toEqual([]);
  });

  it("explains each total with a working that adds up", () => {
    const req = rankReqs(d, as(INITIAL, "hr"))[0]!;
    const k = rankingOf(d, as(INITIAL, "hr"), req);
    for (const lang of ["en", "ar"] as const) {
      for (const r of k.rows) {
        const e = explainRank(r, { say: sayIn(lang), weights: W,
          set: false, skillCount: k.skills.length, from: "seeded" });
        expect([r.input.id, contractProblems(e)]).toEqual([r.input.id, []]);
        expect(e.steps).toHaveLength(5);
      }
    }
  });

  it("moves no seeded count", () => {
    const s = step(INITIAL, "hr", { kind: "rank-weights", reqKey: "req-002",
      weights: { ...W, skills: 20, years: 50 }, before: W });
    expect(waitingCount(d, as(s, "hr"))).toBe(4);
    expect(hiringCount(d, as(s, "hr")))
      .toBe(hiringCount(d, as(INITIAL, "hr")));
  });
});
