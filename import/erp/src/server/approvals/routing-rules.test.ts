import { describe, expect, it } from "vitest";
import { branchFor, qualifies, stepComplete, type Identity } from "./chain";
import { conditionMisses, conditionsMatch, EMPTY_CONTEXT, orderRules, type RuleConditions } from "./conditions";
import { chooseIdentity, selfDecisionRefusal, type DecisionContext } from "./eligibility";
import { linkExpiry, linkRefusal, type LinkRow, type LinkState } from "./link-rules";
import { managersUp, routeLevels, type ReportingLine } from "./routing";

const NO_CONDITIONS: RuleConditions = {
  departmentIds: [],
  branchIds: [],
  costCenterIds: [],
  itemGroups: [],
  partyKeys: [],
  projectIds: [],
  budgetCondition: "ANY",
};

describe("rule conditions", () => {
  it("a rule without conditions covers every document, as before conditions existed", () => {
    expect(conditionsMatch(NO_CONDITIONS, EMPTY_CONTEXT)).toBe(true);
  });

  it("matches when the document has one of the listed values of every condition set", () => {
    const rule = { ...NO_CONDITIONS, departmentIds: ["factory", "yard"], branchIds: ["mussafah"] };
    expect(conditionsMatch(rule, { ...EMPTY_CONTEXT, departmentIds: ["yard"], branchIds: ["mussafah"] })).toBe(true);
    expect(conditionMisses(rule, { ...EMPTY_CONTEXT, departmentIds: ["sales"], branchIds: ["mussafah"] })).toEqual([
      "not the department the rule is for",
    ]);
  });

  it("budget conditions need a known budget status", () => {
    const over = { ...NO_CONDITIONS, budgetCondition: "OVER_BUDGET" as const };
    expect(conditionsMatch(over, { ...EMPTY_CONTEXT, overBudget: true })).toBe(true);
    expect(conditionsMatch(over, { ...EMPTY_CONTEXT, overBudget: false })).toBe(false);
    expect(conditionMisses(over, EMPTY_CONTEXT)).toEqual(["no budget covers the document"]);
    const within = { ...NO_CONDITIONS, budgetCondition: "WITHIN_BUDGET" as const };
    expect(conditionsMatch(within, { ...EMPTY_CONTEXT, overBudget: false })).toBe(true);
  });

  it("tries priority first, then the highest threshold, then the more specific rule", () => {
    const general = { ...NO_CONDITIONS, id: "general", priority: 0, minAmount: 50_000 };
    const factory = { ...NO_CONDITIONS, id: "factory", priority: 0, minAmount: 50_000, departmentIds: ["f"] };
    const big = { ...NO_CONDITIONS, id: "big", priority: 0, minAmount: 100_000 };
    const pinned = { ...NO_CONDITIONS, id: "pinned", priority: 5, minAmount: 0 };
    expect(orderRules([general, factory, big, pinned]).map((r) => r.id)).toEqual(["pinned", "big", "factory", "general"]);
  });
});

/** Ahmed (requester) reports to Bilal, Bilal to Chris, Chris to Dana. */
const LINE: ReportingLine = {
  managerOf: new Map([
    ["ahmed", "bilal"],
    ["bilal", "chris"],
    ["chris", "dana"],
  ]),
  eligible: new Set(["ahmed", "bilal", "chris", "dana"]),
};
const base = { line: LINE, requesterId: "ahmed", excluded: ["ahmed"], fallbackRoleId: "rule-role" };
const level = (over: object) => ({ levelNo: 1, name: "Manager", roleId: null, userIds: [], mode: "ANY" as const, ...over });

describe("manager-chain routing", () => {
  it("walks up the reporting line, nearest first", () => {
    expect(managersUp(LINE, "ahmed", 2, ["ahmed"])).toEqual(["bilal", "chris"]);
  });

  it("passes over the preparer and people who cannot approve, and survives a loop", () => {
    expect(managersUp(LINE, "ahmed", 1, ["ahmed", "bilal"])).toEqual(["chris"]);
    const inactive = { ...LINE, eligible: new Set(["ahmed", "dana"]) };
    expect(managersUp(inactive, "ahmed", 1, [])).toEqual(["dana"]);
    const loop: ReportingLine = { managerOf: new Map([["a", "b"], ["b", "a"]]), eligible: new Set(["a", "b"]) };
    expect(managersUp(loop, "a", 5, [])).toEqual(["b"]);
  });

  it("routes a line-manager level to the manager at the chosen depth", () => {
    const [first] = routeLevels([level({ approverType: "LINE_MANAGER", managerDepth: 2 })], base);
    expect(first.userIds).toEqual(["chris"]);
  });

  it("expands a manager chain into one level per manager, then numbers the whole chain", () => {
    const chain = routeLevels(
      [level({ approverType: "MANAGER_CHAIN", managerDepth: 3 }), level({ name: "Finance", roleId: "finance" })],
      base,
    );
    expect(chain.map((l) => [l.levelNo, l.userIds[0] ?? l.roleId])).toEqual([
      [1, "bilal"],
      [2, "chris"],
      [3, "dana"],
      [4, "finance"],
    ]);
  });

  it("falls back to the level's role, else the rule's role, when nobody is on record", () => {
    const alone = { ...base, requesterId: "dana" };
    expect(routeLevels([level({ approverType: "LINE_MANAGER", roleId: "hr" })], alone)[0].roleId).toBe("hr");
    expect(routeLevels([level({ approverType: "MANAGER_CHAIN" })], alone)[0].roleId).toBe("rule-role");
  });

  it("keeps fixed levels exactly as before", () => {
    const [fixed] = routeLevels([level({ roleId: "gm", mode: "ALL" })], base);
    expect(fixed).toEqual({ levelNo: 1, name: "Manager", roleId: "gm", userIds: [], mode: "ALL" });
  });
});

describe("parallel branches", () => {
  const step = { mode: "ALL" as const, requiredUserIds: [], branchRoleIds: ["finance", "legal"] };
  const finance: Identity = { userId: "f1", userName: "F", roleId: "finance" };

  it("are complete only when every branch has approved", () => {
    expect(stepComplete(step, ["f1"], ["finance"])).toBe(false);
    expect(stepComplete(step, ["f1", "l1"], ["finance", "legal"])).toBe(true);
  });

  it("any holder of a branch role qualifies, and the approval counts for that branch", () => {
    expect(qualifies({ roleId: null, userIds: [], branchRoleIds: ["finance", "legal"] }, finance)).toBe(true);
    expect(branchFor(step.branchRoleIds, [], finance)).toBe("finance");
    expect(branchFor(step.branchRoleIds, ["finance"], { roleId: "admin" })).toBe("legal");
  });

  it("still uses any-one and all-of on ordinary levels", () => {
    expect(stepComplete({ mode: "ANY", requiredUserIds: ["a", "b"] }, ["a"], [])).toBe(true);
    expect(stepComplete({ mode: "ALL", requiredUserIds: ["a", "b"] }, ["a"], [])).toBe(false);
  });

  it("turns away a second approver of a branch that already approved", () => {
    const context: DecisionContext = {
      request: { requestedById: "req", createdById: null },
      actorId: "f2",
      target: { roleId: null, userIds: [], branchRoleIds: ["finance", "legal"] },
      targetLabel: "the approvers",
      previousApprovers: [],
      allowConsecutive: true,
      approvedHere: ["f1"],
      branchesDone: ["finance"],
    };
    const result = chooseIdentity([{ userId: "f2", userName: "F2", roleId: "finance" }], context);
    expect(result).toEqual({ refusal: expect.stringContaining("already approved this level for your branch") });
  });
});

describe("self-approval", () => {
  it("the requester and the preparer can never approve, even when they hold the approving role", () => {
    const request = { requestedById: "req", createdById: "prep" };
    expect(selfDecisionRefusal(request, "req")).toContain("You raised this document");
    expect(selfDecisionRefusal(request, "prep")).toContain("You prepared this document");
    const context: DecisionContext = {
      request,
      actorId: "req",
      target: { roleId: null, userIds: ["req"] },
      targetLabel: "the line manager",
      previousApprovers: [],
      allowConsecutive: true,
      approvedHere: [],
    };
    expect(chooseIdentity([{ userId: "req", userName: "R", roleId: null }], context)).toEqual({
      refusal: "You raised this document, so someone else has to approve it.",
    });
  });
});

describe("approval links", () => {
  const now = new Date("2026-11-16T10:00:00Z");
  const link: LinkRow = { userId: "u1", companyId: "c1", levelNo: 2, expiresAt: linkExpiry(now), usedAt: null };
  const state: LinkState = { userId: "u1", companyId: "c1", now, requestStatus: "PENDING", currentLevel: 2 };

  it("opens for the person it was sent to, while unused, unexpired and at the same level", () => {
    expect(linkRefusal(link, state)).toBeNull();
  });

  it("is single use and expires after 72 hours", () => {
    expect(linkRefusal({ ...link, usedAt: now }, state)).toContain("already been used");
    const later = new Date(now.getTime() + 72 * 3_600_000);
    expect(linkRefusal(link, { ...state, now: later })).toContain("expired");
  });

  it("never works for someone else, another company, a decided request or a later level", () => {
    expect(linkRefusal(link, { ...state, userId: "u2" })).toContain("sent to someone else");
    expect(linkRefusal(link, { ...state, companyId: "c2" })).toContain("another company");
    expect(linkRefusal(link, { ...state, requestStatus: "APPROVED" })).toContain("already been decided");
    expect(linkRefusal(link, { ...state, currentLevel: 3 })).toContain("moved on");
  });
});
