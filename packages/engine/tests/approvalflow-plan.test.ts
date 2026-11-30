import { describe, expect, it } from "vitest";
import { EngineError } from "../src/errors";
import { fils } from "../src/money";
import type { ExprFacts } from "../src/approvalflow/expression";
import { orderRules, pickRule, planChain } from "../src/approvalflow/plan";
import { parseRuleSet, readRuleSet } from "../src/approvalflow/ruleset";

const aed = (n: number) => fils(BigInt(n) * 100n);
const facts = (over: Partial<ExprFacts> = {}): ExprFacts => ({
  lists: { department: ["dep-factory"] }, overBudget: null,
  amount: aed(60_000), discountBps: null, docDate: "2026-11-01", ...over });
const lvl = (name: string, role: string, min = "0", extra = {}) =>
  ({ name, roleId: role, minAmount: min, ...extra });
const code = (fn: () => unknown): string => {
  try { fn(); } catch (e) { return (e as EngineError).code; }
  return "none";
};

const RAW = {
  rules: [
    { id: "general", priority: 0,
      levels: [lvl("Head", "dept", "5000000"), lvl("Finance", "fm",
        "20000000")] },
    { id: "factory", priority: 0,
      when: { kind: "list", field: "department", op: "in",
        values: ["dep-factory"] },
      levels: [lvl("Head", "dept", "5000000")] },
    { id: "big", priority: 0,
      levels: [lvl("Board", "board", "10000000")] },
    { id: "pinned", priority: 5,
      when: { kind: "budget", op: "is", value: "OVER" },
      levels: [lvl("Budget owner", "bo")] },
  ],
  fallback: { hr: "owner" },
  bulk: { enabled: true, max: 20, maxItem: "5000000",
    maxTotal: "50000000" },
};
const SET = parseRuleSet(RAW);
const routing = { line: { managerOf: new Map(), eligible: new Set<string>() },
  requesterId: "req", excluded: ["req"], fallbackRoleId: "hr" };

describe("rule sets", () => {
  it("parse a stored set with money as fils digits", () => {
    expect(SET.rules).toHaveLength(4);
    expect(SET.rules[0]?.levels[1]?.minAmount).toBe(20_000_000n);
    expect(SET.bulk?.caps.maxItem).toBe(5_000_000n);
    expect(SET.fallback).toEqual({ hr: "owner" });
  });
  it("refuse a set that is incomplete, with a code", () => {
    expect(code(() => parseRuleSet({ rules: [] }))).toBe("RULESET_RULES");
    expect(code(() => parseRuleSet({ rules: [{ id: "A b", levels: [] }] })))
      .toBe("RULESET_SHAPE");
    expect(code(() => parseRuleSet({ rules: [{ id: "a", levels: [] }] })))
      .toBe("RULESET_LEVELS");
    expect(code(() => parseRuleSet({ rules: [{ id: "a",
      levels: [lvl("H", "r", "12.5")] }] }))).toBe("RULESET_AMOUNT");
    expect(code(() => parseRuleSet({ rules: [{ id: "a",
      when: { kind: "number", field: "amount", op: "gte" },
      levels: [lvl("H", "r")] }] }))).toBe("EXPR_NUMBER");
    expect(code(() => parseRuleSet({ rules: [RAW.rules[0], RAW.rules[0]] })))
      .toBe("RULESET_SHAPE");
    expect(code(() => parseRuleSet({ rules: [{ id: "a",
      levels: [lvl("S", "r", "0", { approverType: "SUB_CHAINS" })] }] })))
      .toBe("SUB_BRANCHES_MIN");
  });
  it("read without throwing", () => {
    expect(readRuleSet(null)).toBeNull();
    expect(readRuleSet({ rules: "x" })).toBeNull();
    expect(readRuleSet(RAW)?.rules).toHaveLength(4);
  });
});

describe("choosing the rule", () => {
  it("tries priority, then the higher band, then the more specific", () => {
    expect(orderRules(SET.rules).map((r) => r.id))
      .toEqual(["pinned", "big", "factory", "general"]);
  });
  it("takes the first rule whose band and condition the document meets",
    () => {
      expect(pickRule(SET, facts({ amount: aed(150_000) }))?.id)
        .toBe("big");
      expect(pickRule(SET, facts({ amount: aed(60_000),
        overBudget: true }))?.id).toBe("pinned");
      expect(pickRule(SET, facts({ amount: aed(55_000) }))?.id)
        .toBe("factory");
      expect(pickRule(SET, facts({ amount: aed(55_000),
        lists: {} }))?.id).toBe("general");
    });
  it("finds none when no rule covers the document", () => {
    const only = parseRuleSet({ rules: [RAW.rules[2]] });
    expect(pickRule(only, facts({ amount: aed(10) }))).toBeNull();
    expect(planChain(only, facts({ amount: aed(10) }), routing)).toBeNull();
  });
});

describe("planning the chain", () => {
  it("applies the rule's levels for the amount and numbers them", () => {
    const plan = planChain(SET, facts({ lists: {}, amount: aed(250_000) }),
      routing);
    expect(plan?.ruleId).toBe("big");
    expect(plan?.levels.map((l) => [l.levelNo, l.roleId]))
      .toEqual([[1, "board"]]);
    const general = planChain(parseRuleSet({ rules: [RAW.rules[0]] }),
      facts({ amount: aed(250_000) }), routing);
    expect(general?.levels.map((l) => l.roleId)).toEqual(["dept", "fm"]);
    const small = planChain(parseRuleSet({ rules: [RAW.rules[0]] }),
      facts({ amount: aed(60_000) }), routing);
    expect(small?.levels.map((l) => l.roleId)).toEqual(["dept"]);
  });
});
