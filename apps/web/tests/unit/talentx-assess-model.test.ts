import { describe, expect, it } from "vitest";
import {
  cardProblem, earned, scoreOf, setProblem, summarise, validLink,
  type Card, type QSet, type Question,
} from "../../src/talentx/assess/model";
import { SEED_SETS } from "../../src/talentx/assess/seed";

const card = (who: string, r: [number, number, number, number]): Card =>
  ({ id: who, slotId: "s", interviewerId: who, on: "2026-10-27",
    notes: {}, ratings: { skills: r[0], comm: r[1], judgement: r[2],
      fit: r[3] } });

describe("meeting link", () => {
  it("accepts https only, with a host and no credentials", () => {
    expect(validLink("https://meet.example.com/abc")).not.toBeNull();
    expect(validLink(" https://teams.example.com/l/x?y=1 ")).not.toBeNull();
    for (const bad of ["http://meet.example.com/a", "meet.example.com",
      "javascript:alert(1)", "https://", "https://user:p@x.example.com",
      "https://a b.example.com", "https://localhost", "", "ftp://x.com"]) {
      expect(validLink(bad)).toBeNull();
    }
  });
});

describe("scorecards", () => {
  it("averages interviewer means and shows the spread", () => {
    const sum = summarise([card("a", [4, 4, 4, 4]), card("b", [2, 2, 2, 2])]);
    expect(sum.average).toBe(3);
    expect(sum.spread).toBe(2);
    expect(sum.lines.map((l) => l.mean)).toEqual([4, 2]);
    expect(sum.perCriterion[0]).toEqual({ id: "skills", average: 3 });
  });
  it("has no spread under two cards and no average under one", () => {
    expect(summarise([]).average).toBeNull();
    const one = summarise([card("a", [5, 4, 3, 4])]);
    expect(one.average).toBe(4);
    expect(one.spread).toBeNull();
  });
  it("needs every criterion rated 1 to 5", () => {
    expect(cardProblem({ skills: 3, comm: 3, judgement: 3, fit: 3 }))
      .toBeNull();
    expect(cardProblem({ skills: 3 })).toBe("missing");
    expect(cardProblem({ skills: 6, comm: 3, judgement: 3, fit: 3 }))
      .toBe("range");
    expect(cardProblem({ skills: 2.5, comm: 3, judgement: 3, fit: 3 }))
      .toBe("range");
  });
});

describe("question sets", () => {
  const set = SEED_SETS[0]!;
  it("scores all or nothing per question", () => {
    const q = set.questions[1]!;
    expect(earned(q, ["a", "c"])).toBe(3);
    expect(earned(q, ["c", "a"])).toBe(3);
    expect(earned(q, ["a"])).toBe(0);
    expect(earned(q, ["a", "b", "c"])).toBe(0);
  });
  it("is points earned over points on offer with a pass mark", () => {
    const s = scoreOf(set, { q1: ["b"], q2: ["a"], q3: ["b"] }, 60);
    expect(s.earned).toBe(3);
    expect(s.total).toBe(6);
    expect(s.percent).toBe(50);
    expect(s.pass).toBe(false);
    expect(scoreOf(set, { q1: ["b"], q2: ["a"], q3: ["b"] }, 50).pass)
      .toBe(true);
    const all = scoreOf(set, { q1: ["b"], q2: ["a", "c"], q3: ["b"] }, 60);
    expect(all.percent).toBe(100);
    expect(all.rows.map((r) => r.earned)).toEqual([2, 3, 1]);
  });
  it("scores an empty set as zero, never a pass", () => {
    const empty: QSet = { id: "x", title: "x", questions: [] };
    expect(scoreOf(empty, {}, 1).pass).toBe(false);
  });
  it("refuses a malformed set", () => {
    const q: Question = { id: "q1", text: "T", multiple: false, points: 1,
      options: [{ id: "a", text: "x" }, { id: "b", text: "y" }],
      correct: ["a"] };
    expect(setProblem("Name", [q])).toBeNull();
    expect(setProblem(" ", [q])).toBe("title");
    expect(setProblem("N", [])).toBe("none");
    expect(setProblem("N", [{ ...q, options: [q.options[0]!] }]))
      .toBe("options");
    expect(setProblem("N", [{ ...q, correct: [] }])).toBe("correct");
    expect(setProblem("N", [{ ...q, correct: ["a", "b"] }]))
      .toBe("correct");
    expect(setProblem("N", [{ ...q, correct: ["a", "b"], multiple: true }]))
      .toBeNull();
    expect(setProblem("N", [{ ...q, points: 0 }])).toBe("points");
  });
});
