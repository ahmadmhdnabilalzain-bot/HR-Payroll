import { describe, expect, it } from "vitest";
import { EngineError } from "../src/errors";
import {
  balanceOf, debitCreditProblem, duplicateProblems, formatFilsPlain,
  importRules, normalizeIban, normalizeTaxNumber, parseFilsText,
} from "../src/importer";
import { fils } from "../src/money";
import { IMPORT_PACKS } from "../src/rules/import-pack";

const ON = "2026-11-30";
const rules = importRules(ON);
const withTax = importRules(ON, { importTaxNumberDigits: 15 });

describe("normalizeTaxNumber", () => {
  it("accepts the supplied digit count with spaces or dashes", () => {
    expect(normalizeTaxNumber("100-2345-6780-0003", withTax))
      .toBe("100234567800003");
    expect(normalizeTaxNumber("100 234 567 800 003", withTax))
      .toBe("100234567800003");
  });

  it("rejects anything else", () => {
    expect(normalizeTaxNumber("12345", withTax)).toBeNull();
    expect(normalizeTaxNumber("10023456780000A", withTax)).toBeNull();
  });

  it("refuses to run while the length has no value", () => {
    expect(() => normalizeTaxNumber("100234567800003", rules))
      .toThrow(EngineError);
    expect(rules.taxNumberDigits).toBeNull();
  });
});

describe("normalizeIban", () => {
  it("accepts a valid IBAN with spaces", () => {
    expect(normalizeIban("AE07 0331 2345 6789 0123 456", rules))
      .toBe("AE070331234567890123456");
  });

  it("rejects a wrong check digit or length", () => {
    expect(normalizeIban("AE080331234567890123456", rules)).toBeNull();
    expect(normalizeIban("AE07033123456789012345", rules)).toBeNull();
    expect(normalizeIban("not an iban", rules)).toBeNull();
  });

  it("accepts valid IBANs of other countries", () => {
    expect(normalizeIban("GB82WEST12345698765432", rules))
      .toBe("GB82WEST12345698765432");
  });
});

describe("duplicateProblems", () => {
  const rows = [{ rowNo: 2, data: "c1" }, { rowNo: 3, data: "C2" },
    { rowNo: 4, data: "C1" }, { rowNo: 5, data: "" }];

  it("reports later repeats with the first row, ignoring case", () => {
    expect(duplicateProblems(rows, (d) => d, "Customer code")).toEqual([
      { row: 4, column: "Customer code", code: "IMPORT_DUPLICATE",
        params: { column: "Customer code", key: "C1", first: "2" } }]);
  });

  it("can leave the value out of the finding", () => {
    const [hit] = duplicateProblems(rows, (d) => d, "Account", true);
    expect(hit?.code).toBe("IMPORT_DUPLICATE_HIDDEN");
    expect(hit?.params).toEqual({ column: "Account", first: "2" });
  });
});

describe("balances", () => {
  it("works in whole fils so decimal amounts add up exactly", () => {
    const sum = (a: string, b: string) =>
      (parseFilsText(a) ?? 0n) + (parseFilsText(b) ?? 0n);
    expect(sum("0.1", "0.2")).toBe(parseFilsText("0.3"));
    expect(parseFilsText(null)).toBe(0n);
    expect(parseFilsText("1250000.505")).toBe(125000051n);
    expect(parseFilsText("-0.005")).toBe(-1n);
    expect(parseFilsText("12a")).toBeNull();
  });

  it("says whether lines balance and by how much", () => {
    const z = fils(0n);
    expect(balanceOf([{ debit: fils(1000n), credit: z },
      { debit: z, credit: fils(1000n) }])).toEqual({ debit: 1000n,
      credit: 1000n, difference: 0n, balanced: true });
    expect(balanceOf([{ debit: fils(1050n), credit: z },
      { debit: z, credit: fils(1000n) }]).difference).toBe(50n);
    expect(balanceOf([]).balanced).toBe(true);
  });

  it("requires exactly one of debit and credit", () => {
    const z = fils(0n);
    const h = fils(100n);
    expect(debitCreditProblem(h, z)).toBeNull();
    expect(debitCreditProblem(z, h)).toBeNull();
    expect(debitCreditProblem(h, h)).toBe("IMPORT_DEBIT_AND_CREDIT");
    expect(debitCreditProblem(z, z)).toBe("IMPORT_NO_DEBIT_OR_CREDIT");
  });

  it("formats fils for messages", () => {
    expect(formatFilsPlain(fils(123456789n))).toBe("1,234,567.89");
    expect(formatFilsPlain(fils(-5n))).toBe("-0.05");
    expect(formatFilsPlain(fils(0n))).toBe("0.00");
  });
});

describe("import-checks rule pack", () => {
  it("marks every value as a convention and the tax length unsourced", () => {
    const p = IMPORT_PACKS[0];
    expect(p?.params["importYearMin"]?.status).toBe("convention");
    expect(p?.params["importIbanLengthAE"]?.value).toBe(23);
    expect(p?.params["importTaxNumberDigits"]).toEqual(
      { value: null, status: "unsourced", source: null });
  });
});
