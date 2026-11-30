import { describe, expect, it } from "vitest";
import { AR, EN } from "../../src/payables/words";
import { whereOf } from "../../src/payables/where";

const say = (k: keyof typeof EN, v?: Record<string, string | number>) =>
  EN[k].replace(/\{(\w+)\}/g, (_m, n: string) => String(v?.[n] ?? ""));

describe("whereOf: a check's place on the bill, in words", () => {
  it("says the line and the missing detail, with its source", () => {
    expect(whereOf("lines[0].unitPrice (ER 59(1)(h))", say))
      .toBe("line 1, unit price (ER 59(1)(h))");
    expect(whereOf("lines[2].quantity (ER 59(1)(h))", say))
      .toBe("line 3, quantity (ER 59(1)(h))");
  });
  it("never shows the engine's field names", () => {
    for (const p of ["supplierId", "number", "issueDate",
      "lines[0].description", "lines[1].net", "lines[0].taxCode"]) {
      expect(whereOf(p, say)).not.toMatch(/\[|\]|[a-z][A-Z]/);
    }
  });
  it("has an Arabic word for every place it can name", () => {
    for (const k of ["w.line", "w.unitPrice", "w.quantity"] as const) {
      expect(AR[k]).not.toBe("");
    }
  });
});
