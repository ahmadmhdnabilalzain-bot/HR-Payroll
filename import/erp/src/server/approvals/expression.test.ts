import { describe, expect, it } from "vitest";
import { ApprovalDocType, Prisma } from "@prisma/client";
import { conditionMisses, EMPTY_CONTEXT } from "./conditions";
import {
  expressionMisses,
  expressionSize,
  expressionText,
  nodeMet,
  parseExpression,
  storedExpression,
  type ExprFacts,
} from "./expression";
import { CONTEXT_LOOKUPS } from "./context-lookups";

const facts = (over: Partial<ExprFacts> = {}): ExprFacts => ({
  departmentIds: ["dep-factory"],
  branchIds: ["yard-mussafah"],
  costCenterIds: [],
  itemGroups: ["Couplers"],
  partyKeys: ["supplier:s1"],
  projectIds: [],
  overBudget: null,
  amount: 25_000,
  discountPct: null,
  docDate: new Date("2026-10-15T00:00:00Z"),
  ...over,
});
const names = (_field: string, id: string) => id;

describe("parseExpression", () => {
  it("accepts a range and an OR group, and wraps a single condition in a group", () => {
    const expr = parseExpression({
      kind: "group",
      match: "ALL",
      items: [
        { kind: "number", field: "amount", op: "between", value: 10_000, value2: 50_000 },
        {
          kind: "group",
          match: "ANY",
          items: [
            { kind: "list", field: "department", op: "in", values: ["dep-factory"] },
            { kind: "budget", op: "is", value: "OVER" },
          ],
        },
      ],
    });
    expect(expressionSize(expr)).toBe(3);
    expect(parseExpression({ kind: "budget", op: "is", value: "NONE" })?.items).toHaveLength(1);
    expect(parseExpression(null)).toBeNull();
    expect(parseExpression({ kind: "group", match: "ALL", items: [] })).toBeNull();
  });

  it("refuses ranges the wrong way round, incomplete conditions and groups nested too deep", () => {
    expect(() => parseExpression({ kind: "number", field: "amount", op: "between", value: 5, value2: 1 })).toThrow(
      /smaller/,
    );
    expect(() => parseExpression({ kind: "number", field: "amount", op: "between", value: 5 })).toThrow(/both/);
    expect(() =>
      parseExpression({ kind: "date", field: "docDate", op: "between", value: "2026-12-01", value2: "2026-01-01" }),
    ).toThrow(/earlier/);
    expect(() => parseExpression({ kind: "list", field: "party", op: "in", values: [] })).toThrow();
    const deep = { kind: "group", match: "ALL", items: [{ kind: "budget", op: "is", value: "OVER" }] };
    const tooDeep = { kind: "group", match: "ALL", items: [{ ...deep, items: [{ ...deep, items: [deep] }] }] };
    expect(() => parseExpression(tooDeep)).toThrow(/nested/);
    expect(storedExpression(tooDeep)).toBeNull();
  });
});

describe("evaluating expressions", () => {
  const expr = parseExpression({
    kind: "group",
    match: "ALL",
    items: [
      { kind: "number", field: "amount", op: "between", value: 10_000, value2: 50_000 },
      { kind: "date", field: "docDate", op: "onOrAfter", value: "2026-10-01" },
      {
        kind: "group",
        match: "ANY",
        items: [
          { kind: "list", field: "party", op: "in", values: ["supplier:s9"] },
          { kind: "list", field: "itemGroup", op: "notIn", values: ["Scaffold tubes"] },
        ],
      },
    ],
  });

  it("is met when every ALL item and one ANY item holds, with inclusive range ends", () => {
    expect(expr && nodeMet(expr, facts())).toBe(true);
    expect(expr && nodeMet(expr, facts({ amount: 50_000 }))).toBe(true);
    expect(expr && nodeMet(expr, facts({ amount: 10_000 }))).toBe(true);
  });

  it("is not met outside the range, before the date, or when no ANY item holds", () => {
    expect(expr && nodeMet(expr, facts({ amount: 50_000.01 }))).toBe(false);
    expect(expr && nodeMet(expr, facts({ docDate: new Date("2026-09-30T00:00:00Z") }))).toBe(false);
    expect(expr && nodeMet(expr, facts({ itemGroups: ["Scaffold tubes"] }))).toBe(false);
    expect(expr && nodeMet(expr, facts({ docDate: null }))).toBe(false);
  });

  it("explains misses in words for the rule test page", () => {
    const misses = expressionMisses(expr, facts({ amount: 5 }), names);
    expect(misses).toEqual(["not met: Amount (AED) between 10,000 and 50,000"]);
    expect(expr && expressionText(expr, names)).toContain("(Supplier or customer is supplier:s9 or Item group is not");
  });

  it("treats budget status, including no budget, exactly", () => {
    const over = parseExpression({ kind: "budget", op: "is", value: "OVER" });
    const none = parseExpression({ kind: "budget", op: "is", value: "NONE" });
    expect(over && nodeMet(over, facts({ overBudget: true }))).toBe(true);
    expect(over && nodeMet(over, facts({ overBudget: false }))).toBe(false);
    expect(none && nodeMet(none, facts({ overBudget: null }))).toBe(true);
  });
});

describe("rules with an expression", () => {
  const base = {
    departmentIds: [],
    branchIds: [],
    costCenterIds: [],
    itemGroups: [],
    partyKeys: [],
    projectIds: [],
    budgetCondition: "ANY" as const,
  };
  it("a rule without an expression keeps working exactly as before", () => {
    expect(conditionMisses(base, EMPTY_CONTEXT)).toEqual([]);
    expect(conditionMisses({ ...base, conditionExpr: Prisma.JsonNull }, EMPTY_CONTEXT)).toEqual([]);
  });
  it("adds the expression's misses to the list conditions", () => {
    const rule = { ...base, conditionExpr: { kind: "number", field: "amount", op: "gte", value: 100 } };
    expect(conditionMisses(rule, { ...EMPTY_CONTEXT, amount: 50 })).toHaveLength(1);
    expect(conditionMisses(rule, { ...EMPTY_CONTEXT, amount: 150 })).toEqual([]);
  });
});

describe("condition lookups", () => {
  it("cover every approval document type", () => {
    const types = Object.values(ApprovalDocType);
    expect(types.length).toBeGreaterThan(40);
    const missing = types.filter((type) => !(type in CONTEXT_LOOKUPS));
    expect(missing).toEqual([]);
  });
});
