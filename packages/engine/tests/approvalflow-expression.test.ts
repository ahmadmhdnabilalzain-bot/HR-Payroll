import { describe, expect, it } from "vitest";
import { EngineError } from "../src/errors";
import { fils } from "../src/money";
import {
  expressionSize, nodeMet, parseExpression, storedExpression,
  type ExprFacts,
} from "../src/approvalflow/expression";
import {
  fieldConditionMet, fieldConditionProblem, valueMeets,
  type FieldCondition,
} from "../src/approvalflow/fields";
import { expressionMisses, expressionText, errorText }
  from "../src/approvalflow/words";
import type { DocumentFacts } from "../src/approvalflow/types";

const aed = (n: number) => fils(BigInt(n) * 100n);
const facts = (over: Partial<ExprFacts> = {}): ExprFacts => ({
  lists: { department: ["dep-factory"], branch: ["site-north"],
    itemGroup: ["Couplers"], party: ["supplier:s1"] },
  overBudget: null, amount: aed(25_000), discountBps: null,
  docDate: "2026-10-15", ...over });
const names = (_field: string, id: string) => id;
const code = (fn: () => unknown): string => {
  try { fn(); } catch (e) { return (e as EngineError).code; }
  return "none";
};
const amt = (op: string, value: number | string, value2?: number) =>
  ({ kind: "number", field: "amount", op, value, value2 });

describe("parseExpression", () => {
  it("accepts a range and an OR group, wraps a single condition", () => {
    const expr = parseExpression({ kind: "group", match: "ALL", items: [
      amt("between", "1000000", 5_000_000),
      { kind: "group", match: "ANY", items: [
        { kind: "list", field: "department", op: "in",
          values: ["dep-factory"] },
        { kind: "budget", op: "is", value: "OVER" }] }] });
    expect(expressionSize(expr)).toBe(3);
    expect(parseExpression({ kind: "budget", op: "is", value: "NONE" })
      ?.items).toHaveLength(1);
    expect(parseExpression(null)).toBeNull();
    expect(parseExpression({ kind: "group", match: "ALL", items: [] }))
      .toBeNull();
  });

  it("refuses wrong-way ranges, incomplete conditions, deep groups", () => {
    expect(code(() => parseExpression(amt("between", 5, 1))))
      .toBe("EXPR_RANGE_ORDER");
    expect(code(() => parseExpression(amt("between", 5))))
      .toBe("EXPR_RANGE_NEEDED");
    expect(code(() => parseExpression(amt("gte", 1.5)))).toBe("EXPR_NUMBER");
    expect(code(() => parseExpression({ kind: "date", field: "docDate",
      op: "between", value: "2026-12-01", value2: "2026-01-01" })))
      .toBe("EXPR_DATE_ORDER");
    expect(code(() => parseExpression({ kind: "date", field: "docDate",
      op: "onOrAfter", value: "2026-02-30" }))).toBe("EXPR_DATE");
    expect(code(() => parseExpression({ kind: "list", field: "party",
      op: "in", values: [] }))).toBe("EXPR_LIST_EMPTY");
    const deep = { kind: "group", match: "ALL",
      items: [{ kind: "budget", op: "is", value: "OVER" }] };
    const tooDeep = { kind: "group", match: "ALL", items: [
      { ...deep, items: [{ ...deep, items: [deep] }] }] };
    expect(code(() => parseExpression(tooDeep))).toBe("EXPR_TOO_DEEP");
    expect(storedExpression(tooDeep)).toBeNull();
  });

  it("refuses anything that is not plain data of a known shape", () => {
    expect(code(() => parseExpression({ kind: "script", run: "1+1" })))
      .toBe("EXPR_CONDITION_SHAPE");
    expect(code(() => parseExpression("amount > 5")))
      .toBe("EXPR_CONDITION_SHAPE");
    expect(code(() => parseExpression({ kind: "group", match: "SOME",
      items: [amt("gte", 1)] }))).toBe("EXPR_GROUP_SHAPE");
    const many = { kind: "group", match: "ALL",
      items: Array.from({ length: 41 }, () => amt("gte", 1)) };
    expect(code(() => parseExpression(many))).toBe("EXPR_TOO_MANY");
  });

  it("says the problem in both languages", () => {
    try { parseExpression(amt("between", 5, 1)); } catch (e) {
      expect(errorText("en", e as EngineError)).toContain("smaller");
      expect(errorText("ar", e as EngineError)).toContain("الأصغر");
    }
  });
});

describe("evaluating expressions", () => {
  const expr = parseExpression({ kind: "group", match: "ALL", items: [
    amt("between", "1000000", 5_000_000),
    { kind: "date", field: "docDate", op: "onOrAfter", value: "2026-10-01" },
    { kind: "group", match: "ANY", items: [
      { kind: "list", field: "party", op: "in", values: ["supplier:s9"] },
      { kind: "list", field: "itemGroup", op: "notIn",
        values: ["Scaffold tubes"] }] }] });
  const met = (f: ExprFacts) => expr !== null && nodeMet(expr, f);

  it("is met when every ALL item and one ANY item holds, ends inclusive",
    () => {
      expect(met(facts())).toBe(true);
      expect(met(facts({ amount: aed(50_000) }))).toBe(true);
      expect(met(facts({ amount: aed(10_000) }))).toBe(true);
    });

  it("is not met outside the range, before the date, or with no ANY item",
    () => {
      expect(met(facts({ amount: fils(5_000_001n) }))).toBe(false);
      expect(met(facts({ docDate: "2026-09-30" }))).toBe(false);
      expect(met(facts({ lists: { itemGroup: ["Scaffold tubes"] } })))
        .toBe(false);
      expect(met(facts({ docDate: null }))).toBe(false);
    });

  it("explains misses in words", () => {
    expect(expressionMisses(expr, facts({ amount: aed(5) }), names))
      .toEqual(["not met: Amount between AED 10,000.00 and AED 50,000.00"]);
    expect(expr && expressionText(expr, names)).toContain(
      "(Supplier or customer is supplier:s9 or Item group is not");
    expect(expressionMisses(expr, facts(), names)).toEqual([]);
    expect(expressionMisses(expr, facts({ amount: aed(5) }), names, "ar")[0])
      .toContain("غير متحقق");
  });

  it("treats budget status, including no budget, exactly", () => {
    const over = parseExpression({ kind: "budget", op: "is",
      value: "OVER" });
    const none = parseExpression({ kind: "budget", op: "is",
      value: "NONE" });
    expect(over && nodeMet(over, facts({ overBudget: true }))).toBe(true);
    expect(over && nodeMet(over, facts({ overBudget: false }))).toBe(false);
    expect(none && nodeMet(none, facts({ overBudget: null }))).toBe(true);
  });

  it("tests a discount in basis points", () => {
    const e = parseExpression({ kind: "number", field: "discountBps",
      op: "gt", value: 500 });
    expect(e && nodeMet(e, facts({ discountBps: 501 }))).toBe(true);
    expect(e && nodeMet(e, facts({ discountBps: 500 }))).toBe(false);
    expect(e && nodeMet(e, facts({ discountBps: null }))).toBe(false);
  });
});

const doc: DocumentFacts = {
  doc: { paymentTermDays: 90, currency: "AED", note: "" },
  lines: [{ qty: 600, group: "A" }, { qty: 500, group: "B" }],
  custom: { c1: "Gold" } };
const fc = (over: Partial<FieldCondition>): FieldCondition =>
  ({ kind: "field", scope: "doc", name: "paymentTermDays", op: "gt",
    value: 60, ...over });

describe("field conditions", () => {
  it("tests header fields, text without case, and blanks", () => {
    expect(fieldConditionMet(fc({}), doc)).toBe(true);
    expect(fieldConditionMet(fc({ op: "lte", value: 60 }), doc)).toBe(false);
    expect(fieldConditionMet(fc({ name: "currency", op: "eq",
      value: "aed" }), doc)).toBe(true);
    expect(fieldConditionMet(fc({ name: "note", op: "empty" }), doc))
      .toBe(true);
    expect(fieldConditionMet(fc({ name: "missing", op: "ne", value: "x" }),
      doc)).toBe(true);
    expect(fieldConditionMet(fc({ name: "currency", op: "contains",
      value: "E" }), doc)).toBe(true);
  });
  it("tests line fields on any line, every line, or the total", () => {
    const line = (q: FieldCondition["quantifier"], v: number) =>
      fc({ scope: "line", name: "qty", op: "gte", value: v,
        quantifier: q });
    expect(fieldConditionMet(line("any", 600), doc)).toBe(true);
    expect(fieldConditionMet(line("all", 600), doc)).toBe(false);
    expect(fieldConditionMet(line("sum", 1100), doc)).toBe(true);
    expect(fieldConditionMet(line("sum", 1101), doc)).toBe(false);
    expect(fieldConditionMet(line("any", 1), { ...doc, lines: [] }))
      .toBe(false);
  });
  it("tests custom fields, lists and between", () => {
    expect(fieldConditionMet(fc({ scope: "custom", name: "c1", op: "in",
      values: ["gold", "silver"] }), doc)).toBe(true);
    expect(fieldConditionMet(fc({ op: "between", value: 60, value2: 90 }),
      doc)).toBe(true);
    expect(valueMeets(undefined, fc({ op: "notIn", values: ["a"] })))
      .toBe(true);
  });
  it("meets nothing when the document could not be read", () => {
    expect(fieldConditionMet(fc({}), null)).toBe(false);
  });
  it("names what is missing from an incomplete condition", () => {
    expect(fieldConditionProblem(fc({ value: null }))?.code)
      .toBe("FIELD_VALUE_NEEDED");
    expect(fieldConditionProblem(fc({ op: "in", values: [] }))?.code)
      .toBe("FIELD_LIST_NEEDED");
    expect(fieldConditionProblem(fc({ op: "between", value2: null }))?.code)
      .toBe("FIELD_RANGE_NEEDED");
    expect(fieldConditionProblem(fc({ quantifier: "sum" }))?.code)
      .toBe("FIELD_SUM_LINE_ONLY");
    expect(fieldConditionProblem(fc({}))).toBeNull();
  });
  it("reads a field condition inside an expression", () => {
    const e = parseExpression({ kind: "field", scope: "line", name: "qty",
      op: "gt", value: 550, quantifier: "any" });
    expect(e && nodeMet(e, facts({ document: doc }))).toBe(true);
    expect(e && nodeMet(e, facts())).toBe(false);
    expect(code(() => parseExpression({ kind: "field", scope: "doc",
      name: "bad name", op: "eq", value: 1 }))).toBe("EXPR_CONDITION_SHAPE");
    expect(code(() => parseExpression({ kind: "field", scope: "doc",
      name: "x", op: "eq" }))).toBe("FIELD_VALUE_NEEDED");
  });
});
