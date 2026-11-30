import { describe, expect, it } from "vitest";
import { fils } from "../src/money";
import {
  branchFor, consecutiveRefusal, levelComplete, levelsForAmount,
  qualifies, requiredApprovers, stepComplete, stillToApprove,
  type Identity, type LevelDefinition,
} from "../src/approvalflow/chain";
import {
  managersUp, routeLevels, type ReportingLine,
} from "../src/approvalflow/routing";
import { levelLabel } from "../src/approvalflow/words";

const aed = (n: number) => fils(BigInt(n) * 100n);
const level = (levelNo: number, name: string, min: number,
  over: Partial<LevelDefinition> = {}): LevelDefinition =>
  ({ levelNo, name, roleId: "r", userIds: [], mode: "ANY",
    minAmount: aed(min), ...over });

const LEVELS: LevelDefinition[] = [
  level(1, "Department head", 999, { roleId: "dept" }),
  level(2, "Finance manager", 50_000, { roleId: "fm" }),
  level(3, "General manager", 200_000, { roleId: "gm" }),
  level(4, "CEO", 1_000_000, { roleId: null, userIds: ["ceo"] }),
];

describe("levelsForAmount", () => {
  it("always applies the first level, whatever its band", () => {
    expect(levelsForAmount(LEVELS, aed(10)).map((l) => l.name))
      .toEqual(["Department head"]);
  });
  it("adds each level whose band the amount reaches, at the boundary", () => {
    expect(levelsForAmount(LEVELS, aed(50_000)).map((l) => l.name))
      .toEqual(["Department head", "Finance manager"]);
    expect(levelsForAmount(LEVELS, aed(250_000)).map((l) => l.levelNo))
      .toEqual([1, 2, 3]);
    expect(levelsForAmount(LEVELS, aed(1_000_000))).toHaveLength(4);
  });
  it("is exact to the fils at a band edge", () => {
    expect(levelsForAmount(LEVELS, fils(4_999_999n))).toHaveLength(1);
    expect(levelsForAmount(LEVELS, fils(5_000_000n))).toHaveLength(2);
  });
  it("renumbers 1..n in order even stored out of order", () => {
    const shuffled = [LEVELS[3]!, { ...LEVELS[2]!, levelNo: 7 }, LEVELS[0]!];
    expect(levelsForAmount(shuffled, aed(2_000_000))
      .map((l) => [l.levelNo, l.name])).toEqual([
      [1, "Department head"], [2, "CEO"], [3, "General manager"]]);
  });
  it("returns nothing for a rule without levels", () => {
    expect(levelsForAmount([], aed(1_000))).toEqual([]);
  });
});

describe("qualifies", () => {
  it("accepts holders of the role and the named users", () => {
    const a: Identity = { userId: "u1", roleId: "fm" };
    expect(qualifies({ roleId: "fm", userIds: [] }, a)).toBe(true);
    expect(qualifies({ roleId: null, userIds: ["ceo"] },
      { userId: "ceo", roleId: "gm" })).toBe(true);
    expect(qualifies({ roleId: "fm", userIds: [] },
      { userId: "u2", roleId: "gm" })).toBe(false);
  });
  it("lets full access decide, but not through a delegated right", () => {
    const admin: Identity = { userId: "a", roleId: "admin",
      fullAccess: true };
    expect(qualifies({ roleId: "fm", userIds: [] }, admin)).toBe(true);
    expect(qualifies({ roleId: "fm", userIds: [] },
      { ...admin, delegated: true })).toBe(false);
  });
});

describe("all-of levels", () => {
  it("needs every required approver, without the raiser", () => {
    const required = requiredApprovers({ roleId: "board", userIds: [] },
      ["b1", "b2", "raiser"], ["raiser", ""]);
    expect(required).toEqual(["b1", "b2"]);
    expect(levelComplete("ALL", required, ["b1"])).toBe(false);
    expect(stillToApprove(required, ["b1"])).toEqual(["b2"]);
    expect(levelComplete("ALL", required, ["b2", "b1"])).toBe(true);
  });
  it("prefers named users over role holders", () => {
    expect(requiredApprovers({ roleId: "board", userIds: ["x", "x", "y"] },
      ["b1"], [])).toEqual(["x", "y"]);
  });
  it("treats a level with nobody required as any-one", () => {
    expect(levelComplete("ALL", [], ["someone"])).toBe(true);
    expect(levelComplete("ANY", ["a", "b"], [])).toBe(false);
    expect(levelComplete("ANY", ["a", "b"], ["b"])).toBe(true);
  });
});

describe("consecutiveRefusal", () => {
  it("refuses whoever signed the previous level, also as a delegate", () => {
    expect(consecutiveRefusal(["u1"], ["u1", "u1"], false))
      .toEqual({ code: "CONSECUTIVE_LEVEL", params: {} });
    expect(consecutiveRefusal(["absent", "delegate"],
      ["delegate", "delegate"], false)?.code).toBe("CONSECUTIVE_LEVEL");
  });
  it("allows it when the rule says so, and allows someone new", () => {
    expect(consecutiveRefusal(["u1"], ["u1"], true)).toBeNull();
    expect(consecutiveRefusal(["u1"], ["u2"], false)).toBeNull();
  });
});

/** Ahmed (requester) reports to Bilal, Bilal to Chris, Chris to Dana. */
const LINE: ReportingLine = {
  managerOf: new Map([["ahmed", "bilal"], ["bilal", "chris"],
    ["chris", "dana"]]),
  eligible: new Set(["ahmed", "bilal", "chris", "dana"]),
};
const base = { line: LINE, requesterId: "ahmed", excluded: ["ahmed"],
  fallbackRoleId: "rule-role" };
const typed = (over: object) => ({ levelNo: 1, name: "Manager",
  roleId: null, userIds: [], mode: "ANY" as const, ...over });

describe("manager-chain routing", () => {
  it("walks up the reporting line, nearest first", () => {
    expect(managersUp(LINE, "ahmed", 2, ["ahmed"]))
      .toEqual(["bilal", "chris"]);
  });
  it("passes over excluded and ineligible people, survives a loop", () => {
    expect(managersUp(LINE, "ahmed", 1, ["ahmed", "bilal"]))
      .toEqual(["chris"]);
    const inactive = { ...LINE, eligible: new Set(["ahmed", "dana"]) };
    expect(managersUp(inactive, "ahmed", 1, [])).toEqual(["dana"]);
    const loop: ReportingLine = { managerOf: new Map([["a", "b"],
      ["b", "a"]]), eligible: new Set(["a", "b"]) };
    expect(managersUp(loop, "a", 5, [])).toEqual(["b"]);
  });
  it("routes a line-manager level to the manager at the depth", () => {
    const [first] = routeLevels(
      [typed({ approverType: "LINE_MANAGER", managerDepth: 2 })], base);
    expect(first?.userIds).toEqual(["chris"]);
  });
  it("expands a manager chain into one level per manager", () => {
    const chain = routeLevels([
      typed({ approverType: "MANAGER_CHAIN", managerDepth: 3 }),
      typed({ name: "Finance", roleId: "finance" })], base);
    expect(chain.map((l) => [l.levelNo, l.userIds[0] ?? l.roleId]))
      .toEqual([[1, "bilal"], [2, "chris"], [3, "dana"], [4, "finance"]]);
    expect(chain.map((l) => l.up)).toEqual([undefined, 2, 3, undefined]);
  });
  it("falls back to the level's role, else the rule's role", () => {
    const alone = { ...base, requesterId: "dana" };
    const hr = routeLevels([typed({ approverType: "LINE_MANAGER",
      roleId: "hr" })], alone);
    expect(hr[0]?.roleId).toBe("hr");
    expect(hr[0]?.note).toBe("NO_MANAGER");
    expect(routeLevels([typed({ approverType: "MANAGER_CHAIN" })], alone)[0]
      ?.roleId).toBe("rule-role");
  });
  it("keeps fixed levels exactly as before", () => {
    const [fixed] = routeLevels([typed({ roleId: "gm", mode: "ALL" })],
      base);
    expect(fixed).toEqual({ levelNo: 1, name: "Manager", roleId: "gm",
      userIds: [], mode: "ALL" });
  });
  it("goes up to the manager whose limit covers the amount", () => {
    const limits: Record<string, bigint> = { bilal: 100_000n,
      chris: 5_000_000n };
    const input = { ...base, amount: aed(20_000),
      limitOf: (u: string) => limits[u] === undefined ? null
        : fils(limits[u]!) };
    const all = routeLevels([typed({ approverType: "MANAGER_LIMIT" })],
      input);
    expect(all.map((l) => l.userIds[0])).toEqual(["bilal", "chris"]);
    const last = routeLevels([typed({ approverType: "MANAGER_LIMIT",
      finalApproverOnly: true })], input);
    expect(last.map((l) => l.userIds[0])).toEqual(["chris"]);
    const none = routeLevels([typed({ approverType: "MANAGER_LIMIT" })],
      { ...input, amount: aed(900_000) });
    expect(none[0]?.note).toBe("NO_LIMIT_MANAGER");
    expect(none[0]?.roleId).toBe("rule-role");
  });
  it("labels routed levels in both languages", () => {
    const [l] = routeLevels([typed({ name: "Manager",
      approverType: "LINE_MANAGER" })], base);
    expect(levelLabel(l!, "en", (id) => id.toUpperCase()))
      .toBe("Manager: BILAL");
    const alone = routeLevels([typed({ approverType: "LINE_MANAGER" })],
      { ...base, requesterId: "dana" });
    expect(levelLabel(alone[0]!, "en")).toBe("Manager (no manager on record)");
    expect(levelLabel(alone[0]!, "ar")).toContain("Manager");
  });
});

describe("parallel branches", () => {
  const step = { mode: "ALL" as const, requiredUserIds: [],
    branchRoleIds: ["finance", "legal"] };
  const finance: Identity = { userId: "f1", roleId: "finance" };

  it("are complete only when every branch has signed", () => {
    expect(stepComplete(step, ["f1"], ["finance"])).toBe(false);
    expect(stepComplete(step, ["f1", "l1"], ["finance", "legal"]))
      .toBe(true);
  });
  it("any holder of a branch role qualifies, counting for that branch", () => {
    expect(qualifies({ roleId: null, userIds: [],
      branchRoleIds: ["finance", "legal"] }, finance)).toBe(true);
    expect(branchFor(step.branchRoleIds, [], finance)).toBe("finance");
    expect(branchFor(step.branchRoleIds, ["finance"], { roleId: "admin" }))
      .toBe("legal");
    expect(branchFor([], [], finance)).toBeNull();
  });
  it("still uses any-one and all-of on ordinary levels", () => {
    expect(stepComplete({ mode: "ANY", requiredUserIds: ["a", "b"] },
      ["a"], [])).toBe(true);
    expect(stepComplete({ mode: "ALL", requiredUserIds: ["a", "b"] },
      ["a"], [])).toBe(false);
  });
  it("routes a ROLE_BRANCHES level to its roles", () => {
    const [l] = routeLevels([typed({ approverType: "ROLE_BRANCHES",
      branchRoleIds: ["finance", "legal"] })], base);
    expect(l?.branchRoleIds).toEqual(["finance", "legal"]);
    expect(l?.mode).toBe("ALL");
  });
});
