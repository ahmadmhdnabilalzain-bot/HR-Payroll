import { describe, expect, it } from "vitest";
import {
  consecutiveRefusal,
  levelComplete,
  levelsForAmount,
  qualifies,
  requiredApprovers,
  stillToApprove,
  type LevelDefinition,
} from "./chain";
import { chooseIdentity, type DecisionContext } from "./eligibility";

const LEVELS: LevelDefinition[] = [
  { levelNo: 1, name: "Department head", roleId: "dept", userIds: [], mode: "ANY", minAmount: 999 },
  { levelNo: 2, name: "Finance manager", roleId: "fm", userIds: [], mode: "ANY", minAmount: 50_000 },
  { levelNo: 3, name: "General manager", roleId: "gm", userIds: [], mode: "ANY", minAmount: 200_000 },
  { levelNo: 4, name: "CEO", roleId: null, userIds: ["ceo"], mode: "ANY", minAmount: 1_000_000 },
];

describe("levelsForAmount", () => {
  it("always applies the first level, whatever its band", () => {
    expect(levelsForAmount(LEVELS, 10).map((l) => l.name)).toEqual(["Department head"]);
  });
  it("adds each level whose band the amount reaches, at the boundary too", () => {
    expect(levelsForAmount(LEVELS, 50_000).map((l) => l.name)).toEqual(["Department head", "Finance manager"]);
    expect(levelsForAmount(LEVELS, 250_000).map((l) => l.levelNo)).toEqual([1, 2, 3]);
    expect(levelsForAmount(LEVELS, 1_000_000)).toHaveLength(4);
  });
  it("renumbers levels 1..n in order even when stored out of order or with gaps", () => {
    const shuffled = [LEVELS[3], { ...LEVELS[2], levelNo: 7 }, LEVELS[0]];
    expect(levelsForAmount(shuffled, 2_000_000).map((l) => [l.levelNo, l.name])).toEqual([
      [1, "Department head"],
      [2, "CEO"],
      [3, "General manager"],
    ]);
  });
  it("returns nothing for a rule without levels", () => {
    expect(levelsForAmount([], 1_000)).toEqual([]);
  });
});

describe("qualifies", () => {
  it("accepts holders of the level's role and its named users", () => {
    expect(qualifies({ roleId: "fm", userIds: [] }, { userId: "u1", userName: "A", roleId: "fm" })).toBe(true);
    expect(qualifies({ roleId: null, userIds: ["ceo"] }, { userId: "ceo", userName: "C", roleId: "gm" })).toBe(true);
    expect(qualifies({ roleId: "fm", userIds: [] }, { userId: "u2", userName: "B", roleId: "gm" })).toBe(false);
  });
  it("lets an administrator decide, but not through someone else's delegated right", () => {
    expect(
      qualifies({ roleId: "fm", userIds: [] }, { userId: "a", userName: "Admin", roleId: "admin", fullAccess: true }),
    ).toBe(true);
    expect(
      qualifies(
        { roleId: "fm", userIds: [] },
        { userId: "a", userName: "Admin", roleId: "admin", fullAccess: true, delegated: true },
      ),
    ).toBe(false);
  });
});

describe("all-of levels", () => {
  it("needs every required approver, without the requester or preparer", () => {
    const required = requiredApprovers({ roleId: "board", userIds: [] }, ["b1", "b2", "raiser"], ["raiser", ""]);
    expect(required).toEqual(["b1", "b2"]);
    expect(levelComplete("ALL", required, ["b1"])).toBe(false);
    expect(stillToApprove(required, ["b1"])).toEqual(["b2"]);
    expect(levelComplete("ALL", required, ["b2", "b1"])).toBe(true);
  });
  it("prefers named users over role holders", () => {
    expect(requiredApprovers({ roleId: "board", userIds: ["x", "x", "y"] }, ["b1"], [])).toEqual(["x", "y"]);
  });
  it("treats a level with nobody required as any-one", () => {
    expect(levelComplete("ALL", [], ["someone"])).toBe(true);
    expect(levelComplete("ANY", ["a", "b"], [])).toBe(false);
    expect(levelComplete("ANY", ["a", "b"], ["b"])).toBe(true);
  });
});

describe("consecutiveRefusal", () => {
  it("refuses whoever approved the previous level, directly or as a delegate", () => {
    expect(consecutiveRefusal(["u1"], ["u1", "u1"], false)).toMatch(/previous level/);
    expect(consecutiveRefusal(["absent", "delegate"], ["delegate", "delegate"], false)).toMatch(/previous level/);
  });
  it("allows it when the rule says so, and allows someone new", () => {
    expect(consecutiveRefusal(["u1"], ["u1"], true)).toBeNull();
    expect(consecutiveRefusal(["u1"], ["u2"], false)).toBeNull();
  });
});

describe("chooseIdentity", () => {
  const base: DecisionContext = {
    request: { requestedById: "raiser", createdById: "preparer" },
    actorId: "me",
    target: { roleId: "fm", userIds: [] },
    targetLabel: "a Finance manager",
    previousApprovers: [],
    allowConsecutive: false,
    approvedHere: [],
  };
  const me = { userId: "me", userName: "Me", roleId: "fm" };

  it("uses the actor's own right first", () => {
    expect(chooseIdentity([me], base)).toEqual({ identity: me });
  });
  it("refuses someone outside the level, naming who decides", () => {
    expect(chooseIdentity([{ ...me, roleId: "sales" }], base)).toEqual({
      refusal: "Only a Finance manager can decide this request.",
    });
  });
  it("uses a delegated right when the actor's own does not qualify", () => {
    const covering = { userId: "fm1", userName: "Absent FM", roleId: "fm", delegated: true };
    expect(chooseIdentity([{ ...me, roleId: "sales" }, covering], base)).toEqual({ identity: covering });
  });
  it("refuses a delegate acting for the person who raised the document", () => {
    const covering = { userId: "raiser", userName: "Raiser", roleId: "fm", delegated: true };
    const result = chooseIdentity([{ ...me, roleId: "sales" }, covering], base);
    expect(result).toEqual({ refusal: expect.stringMatching(/Raiser, whom you cover for/) });
  });
  it("never lets the raiser approve, even with a delegated right", () => {
    const covering = { userId: "fm1", userName: "Absent FM", roleId: "fm", delegated: true };
    const result = chooseIdentity([{ ...me, userId: "raiser" }, covering], { ...base, actorId: "raiser" });
    expect(result).toEqual({ refusal: expect.stringMatching(/You raised this document/) });
  });
  it("refuses a second approval of the same level and consecutive levels", () => {
    expect(chooseIdentity([me], { ...base, approvedHere: ["me"] })).toEqual({
      refusal: expect.stringMatching(/already approved this level/),
    });
    expect(chooseIdentity([me], { ...base, previousApprovers: ["me"] })).toEqual({
      refusal: expect.stringMatching(/previous level/),
    });
    expect(chooseIdentity([me], { ...base, previousApprovers: ["me"], allowConsecutive: true })).toEqual({
      identity: me,
    });
  });
  it("refuses a delegate who already signed this level for someone else (the signer counts, not only the covered)", () => {
    // decide.ts lists both the covered approver and the person who signed for them as having approved here.
    const covering = { userId: "fm2", userName: "Other FM", roleId: "fm", delegated: true };
    expect(chooseIdentity([me, covering], { ...base, approvedHere: ["fm1", "me"] })).toEqual({
      refusal: expect.stringMatching(/already approved this level/),
    });
  });
});
