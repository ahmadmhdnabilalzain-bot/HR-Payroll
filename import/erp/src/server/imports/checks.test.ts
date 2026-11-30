import { describe, expect, it } from "vitest";
import { balanceOf, cents, debitCreditProblem, duplicateProblems, money2, normalizeIban, normalizeTrn } from "./checks";

describe("normalizeTrn", () => {
  it("accepts 15 digits with spaces or dashes", () => {
    expect(normalizeTrn("100-2345-6780-0003")).toBe("100234567800003");
    expect(normalizeTrn("100 234 567 800 003")).toBe("100234567800003");
  });

  it("rejects anything else", () => {
    expect(normalizeTrn("12345")).toBeNull();
    expect(normalizeTrn("10023456780000A")).toBeNull();
  });
});

describe("normalizeIban", () => {
  it("accepts a valid UAE IBAN with spaces", () => {
    expect(normalizeIban("AE07 0331 2345 6789 0123 456")).toBe("AE070331234567890123456");
  });

  it("rejects a wrong check digit or length", () => {
    expect(normalizeIban("AE080331234567890123456")).toBeNull();
    expect(normalizeIban("AE07033123456789012345")).toBeNull();
    expect(normalizeIban("not an iban")).toBeNull();
  });

  it("accepts valid IBANs of other countries", () => {
    expect(normalizeIban("GB82WEST12345698765432")).toBe("GB82WEST12345698765432");
  });
});

describe("duplicateProblems", () => {
  it("reports later repeats with the first row, ignoring case", () => {
    const rows = [{ rowNo: 2, data: "c1" }, { rowNo: 3, data: "C2" }, { rowNo: 4, data: "C1" }, { rowNo: 5, data: "" }];
    expect(duplicateProblems(rows, (d) => d, "Customer code")).toEqual([
      { row: 4, column: "Customer code", message: "Customer code C1 already appears on row 2. Each one may appear only once." },
    ]);
  });
});

describe("balances", () => {
  it("works in whole cents so decimal amounts add up exactly", () => {
    expect(cents("0.1") + cents("0.2")).toBe(cents("0.3"));
    expect(cents(null)).toBe(0);
    expect(cents("1250000.505")).toBe(125000051);
  });

  it("says whether lines balance and by how much", () => {
    expect(balanceOf([{ debit: 1000, credit: 0 }, { debit: 0, credit: 1000 }])).toEqual({ debit: 1000, credit: 1000, difference: 0, balanced: true });
    expect(balanceOf([{ debit: 1050, credit: 0 }, { debit: 0, credit: 1000 }]).difference).toBe(50);
    expect(balanceOf([]).balanced).toBe(true);
  });

  it("requires exactly one of debit and credit", () => {
    expect(debitCreditProblem(100, 0)).toBeNull();
    expect(debitCreditProblem(0, 100)).toBeNull();
    expect(debitCreditProblem(100, 100)).toMatch(/not both/);
    expect(debitCreditProblem(0, 0)).toMatch(/Enter a debit or a credit/);
  });

  it("formats cents for messages", () => {
    expect(money2(123456789)).toBe("1,234,567.89");
    expect(money2(-5)).toBe("-0.05");
    expect(money2(0)).toBe("0.00");
  });
});
