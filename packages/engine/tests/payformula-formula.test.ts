import { describe, expect, it } from "vitest";
import { EngineError } from "../src/errors";
import {
  evaluateFormula, formulaVariables, fromCount, fromFils, toFils,
} from "../src/payformula";
import { fils } from "../src/money";
import { MAX } from "./payformula-fixture";

const vars = new Map<string, bigint>([
  ["BASIC", fromFils(fils(300000n))],
  ["PAID_DAYS", fromCount(26)],
  ["RATE", fromFils(fils(12000n))],
]);
const run = (f: string): bigint => toFils(evaluateFormula(f, vars, MAX));
const code = (f: string): string => {
  try {
    run(f);
  } catch (e) {
    return e instanceof EngineError ? e.code : "OTHER";
  }
  return "NONE";
};

describe("evaluateFormula", () => {
  it("follows operator precedence and brackets", () => {
    expect(run("BASIC / 30 * PAID_DAYS")).toBe(260000n);
    expect(run("(BASIC + 600) * 2 - 100")).toBe(710000n);
    expect(run("-RATE + 20")).toBe(-10000n);
  });

  it("supports the safe functions", () => {
    expect(run("MIN(BASIC, 2500)")).toBe(250000n);
    expect(run("MAX(BASIC * 0.1, 500)")).toBe(50000n);
    expect(run("ROUND(BASIC / 7)")).toBe(42857n);
    expect(run("IF(GE(PAID_DAYS, 26), 300, 0)")).toBe(30000n);
    expect(run("IF(LT(PAID_DAYS, 26), 300, 0)")).toBe(0n);
  });

  it("gives zero for a division by zero", () => {
    expect(run("BASIC / (PAID_DAYS - 26)")).toBe(0n);
  });

  it("refuses unknown names, functions and characters", () => {
    expect(code("BONUS * 2")).toBe("FORMULA_UNKNOWN_NAME");
    expect(code("process.exit(1)")).toBe("FORMULA_CHARACTER");
    expect(code("SQRT(BASIC)")).toBe("FORMULA_FUNCTION");
    expect(code("BASIC ** 2")).toBe("FORMULA_UNEXPECTED");
    expect(code("(BASIC")).toBe("FORMULA_BRACKET");
    expect(code("MIN(BASIC)")).toBe("FORMULA_ARITY");
    expect(code("")).toBe("FORMULA_EMPTY");
  });

  it("lists the variables a formula uses", () => {
    expect(formulaVariables("basic / 30 * paid_days + MIN(RATE, 5)", MAX)
      .sort()).toEqual(["BASIC", "PAID_DAYS", "RATE"]);
  });

  it("refuses a formula longer than the pack limit", () => {
    const long = `1${" + 1".repeat(100)}`;
    expect(() => evaluateFormula(long, vars, MAX)).toThrow(EngineError);
    expect(evaluateFormula(long, vars, 500)).toBe(fromCount(101));
  });

  it("keeps decimals exact where a float would drift", () => {
    expect(run("0.1 + 0.2 - 0.3")).toBe(0n);
    expect(run("BASIC * 0.0125")).toBe(3750n);
    expect(code("1.0000000001")).toBe("FORMULA_NUMBER_PRECISION");
  });

  it("rounds half up once at the end, away from zero", () => {
    expect(run("0.005")).toBe(1n);
    expect(run("-0.005")).toBe(-1n);
    expect(run("0.004")).toBe(0n);
  });
});
