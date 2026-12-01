import { describe, expect, it } from "vitest";
import { fitOf, gradeFit, POINTS, rankPool, type Member }
  from "../../src/talentx/succession/match";
import type { SkillId } from "../../src/postings/skills";

const need = { skills: ["clients", "sales", "credit"] as SkillId[],
  grade: 7 };
const m = (personId: string, skills: SkillId[], grade: number,
  poolId = "p1"): Member => ({ personId, poolId, skills, grade });

describe("grade fit", () => {
  it("is 30 on the same grade, 20, 10, then nothing", () => {
    expect(gradeFit(7, 7)).toBe(POINTS.sameGrade);
    expect(gradeFit(7, 6)).toBe(20);
    expect(gradeFit(7, 9)).toBe(10);
    expect(gradeFit(7, 10)).toBe(0);
  });
});

describe("one member against the requisition", () => {
  it("needs at least one shared skill", () => {
    expect(fitOf(need, m("a", ["aml", "reporting"], 7))).toBeNull();
  });
  it("adds 15 per shared skill, at most three, and the grade", () => {
    const f = fitOf(need, m("a", ["clients", "sales", "credit", "aml"], 7))!;
    expect(f.shared).toEqual(["clients", "sales", "credit"]);
    expect(f.score).toBe(3 * 15 + 30);
    expect(f.gradeGap).toBe(0);
  });
  it("counts the grades apart", () => {
    const f = fitOf(need, m("a", ["clients"], 5))!;
    expect(f.gradeGap).toBe(2);
    expect(f.score).toBe(15 + 10);
  });
});

describe("ranking a pool", () => {
  const members: Member[] = [
    m("low", ["clients"], 4),
    m("best", ["clients", "sales"], 7),
    m("tie-b", ["sales"], 6),
    m("tie-a", ["sales"], 6),
    m("other-pool", ["clients", "sales", "credit"], 7, "p2"),
    m("none", ["aml"], 7),
  ];
  it("ranks by score, then the closer grade, then by id", () => {
    const got = rankPool(need, { id: "p1" }, members).map((f) => f.personId);
    expect(got).toEqual(["best", "tie-a", "tie-b", "low"]);
  });
  it("only ranks the members of the pool it is given", () => {
    const got = rankPool(need, { id: "p2" }, members).map((f) => f.personId);
    expect(got).toEqual(["other-pool"]);
  });
  it("suggests nobody when nobody shares a skill", () => {
    expect(rankPool(need, { id: "p1" }, [m("x", ["aml"], 7)])).toEqual([]);
  });
});
