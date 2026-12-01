import { describe, expect, it } from "vitest";
import { countsOf, personView, refusal, replay, roleRows, strengthOf,
  type Payload, type Stamp, type SuccEvent }
  from "../../src/talentx/succession/model";
import { SEED } from "../../src/talentx/succession/seed";

const st: Stamp = { by: "emp-028", role: "hr", on: "2026-10-27" };
let n = 0;
const ev = (p: Payload): SuccEvent => ({ id: `t${++n}`, stamp: st, p,
  undone: false });
const c = (now: number, soon: number, later: number, emergency: number) =>
  ({ now, soon, later, emergency });

describe("bench strength rule", () => {
  it("none is a Gap", () => {
    expect(strengthOf(c(0, 0, 0, 0))).toMatchObject({ level: "gap",
      score: 0, rule: "none" });
  });
  it("only emergency cover is Thin", () => {
    expect(strengthOf(c(0, 0, 0, 2)).level).toBe("thin");
    expect(strengthOf(c(0, 1, 3, 0)).level).toBe("thin");
  });
  it("one ready now or two soon is Covered", () => {
    expect(strengthOf(c(1, 0, 0, 0)).level).toBe("covered");
    expect(strengthOf(c(0, 2, 0, 0)).level).toBe("covered");
  });
  it("two now, or now and soon, is Strong", () => {
    expect(strengthOf(c(2, 0, 0, 0)).level).toBe("strong");
    expect(strengthOf(c(1, 1, 0, 0)).level).toBe("strong");
  });
  it("sums the points: 6, 4, 2, 1", () => {
    expect(strengthOf(c(1, 1, 1, 1)).score).toBe(13);
  });
});

describe("replay and refusals", () => {
  it("seeds three critical roles with successors", () => {
    const v = replay(SEED, []);
    expect(v.roles).toHaveLength(3);
    expect(v.successors.length).toBeGreaterThanOrEqual(5);
    expect(v.pools.map((x) => x.name)).toContain("Future branch managers");
    const rows = roleRows(v);
    expect(rows[0]!.strength.level).not.toBe("strong");
  });
  it("refuses what does not fit", () => {
    const v = replay(SEED, []);
    expect(refusal(v, { kind: "mark", jobKey: "branch-manager",
      reason: "x", risk: "low", impact: "low", impactWhy: "x" }))
      .toBe("already-critical");
    expect(refusal(v, { kind: "mark", jobKey: "teller", reason: " ",
      risk: "low", impact: "low", impactWhy: "x" })).toBe("reason");
    expect(refusal(v, { kind: "nominate", jobKey: "teller",
      personId: "emp-007", readiness: "now", note: "", action: "a",
      due: "2027-01-31" })).toBe("not-critical");
    expect(refusal(v, { kind: "pool", name: "future BRANCH managers",
      purpose: "" })).toBe("pool-exists");
    expect(refusal(v, { kind: "drop", poolId: "seed-10",
      personId: "emp-005", reason: "" })).toBe("reason");
  });
  it("a taken-back step leaves the picture", () => {
    const e = ev({ kind: "mark", jobKey: "teller", reason: "r",
      risk: "low", impact: "low", impactWhy: "r" });
    expect(replay([], [e]).roles).toHaveLength(1);
    expect(replay([], [{ ...e, undone: true }]).roles).toHaveLength(0);
  });
  it("the person view lists roles and pools", () => {
    const v = replay(SEED, []);
    const pv = personView(v, "emp-005");
    expect(pv.successorOf.map((x) => x.jobKey)).toEqual(["branch-manager"]);
    expect(pv.pools).toHaveLength(1);
    expect(countsOf(v, "branch-manager")).toEqual(c(0, 0, 1, 1));
  });
});
