import { describe, expect, it } from "vitest";
import { D } from "@/server/money";
import { evaluateFormula, formulaVariables } from "./formula";

const vars = new Map([
  ["BASIC", D(3000)],
  ["PAID_DAYS", D(26)],
  ["RATE", D(120)],
]);
const run = (formula: string) => evaluateFormula(formula, vars).toFixed(2);

describe("evaluateFormula", () => {
  it("follows operator precedence and brackets", () => {
    expect(run("BASIC / 30 * PAID_DAYS")).toBe("2600.00");
    expect(run("(BASIC + 600) * 2 - 100")).toBe("7100.00");
    expect(run("-RATE + 20")).toBe("-100.00");
  });

  it("supports the safe functions", () => {
    expect(run("MIN(BASIC, 2500)")).toBe("2500.00");
    expect(run("MAX(BASIC * 0.1, 500)")).toBe("500.00");
    expect(run("ROUND(BASIC / 7)")).toBe("428.57");
    expect(run("IF(GE(PAID_DAYS, 26), 300, 0)")).toBe("300.00");
    expect(run("IF(LT(PAID_DAYS, 26), 300, 0)")).toBe("0.00");
  });

  it("gives zero for a division by zero", () => {
    expect(run("BASIC / (PAID_DAYS - 26)")).toBe("0.00");
  });

  it("refuses unknown names, functions and characters", () => {
    expect(() => run("BONUS * 2")).toThrow(/BONUS is not a known/);
    expect(() => run("process.exit(1)")).toThrow(/cannot be used/);
    expect(() => run("SQRT(BASIC)")).toThrow(/SQRT is not a function/);
    expect(() => run("BASIC ** 2")).toThrow(/cannot be used/);
    expect(() => run("(BASIC")).toThrow(/not closed/);
    expect(() => run("MIN(BASIC)")).toThrow(/takes 2 values/);
    expect(() => run("")).toThrow(/empty/);
  });

  it("lists the variables a formula uses", () => {
    expect(formulaVariables("basic / 30 * paid_days + MIN(RATE, 5)").sort()).toEqual(["BASIC", "PAID_DAYS", "RATE"]);
  });
});
