import { describe, expect, it } from "vitest";
import { SALES } from "../../src/taxreturns/sales-register";
import {
  isRegisterJournal,
  REGISTER_PREFIX,
  registerLines,
  registerPostings,
} from "../../src/ledger/register";

/**
 * The sales register posts to the ledger (s3). The register's own
 * figures are the fixed fee-income rows: net 10,287,200.00, VAT
 * 368,360.00, gross 10,655,560.00 (credit note subtracted).
 */
const sum = (xs: readonly bigint[]) => xs.reduce((n, x) => n + x, 0n);

describe("the register's rows", () => {
  it("holds the July to October figures, credit note subtracted", () => {
    const sign = (x: (typeof SALES)[number]) =>
      x.kind === "credit-note" ? -1 : 1;
    const net = SALES.reduce((n, x) => n + sign(x) * x.net, 0);
    const vat = SALES.reduce((n, x) => n + sign(x) * x.vat, 0);
    expect(SALES.length).toBe(17);
    expect(net).toBe(1_028_720_000);
    expect(vat).toBe(36_836_000);
    expect(net + vat).toBe(1_065_556_000);
  });
});

describe("the register's journals", () => {
  const journals = registerPostings();

  it("posts one journal per row, each with its own register id", () => {
    expect(journals.length).toBe(SALES.length);
    const ids = journals.map((j) => j.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id.startsWith(REGISTER_PREFIX)).toBe(true);
      expect(isRegisterJournal(id)).toBe(true);
    }
    expect(ids.some((id) => id.startsWith("auto:sales:"))).toBe(false);
  });

  it("balances every journal (debits equal credits)", () => {
    for (const j of journals) {
      const dr = sum(j.lines.map((l) => l.debit));
      const cr = sum(j.lines.map((l) => l.credit));
      expect(dr, j.id).toBe(cr);
      expect(dr > 0n, j.id).toBe(true);
    }
  });

  it("debits receivables, credits income and output VAT", () => {
    const fee = journals.find((j) => j.id === `${REGISTER_PREFIX}SI-202607-1`)!;
    const acct = (code: string) => fee.lines.filter((l) => l.account === code);
    expect(acct("1310")[0]!.debit).toBe(145_000_000n + 7_250_000n);
    expect(acct("4010")[0]!.credit).toBe(145_000_000n);
    expect(acct("2310")[0]!.credit).toBe(7_250_000n);
    const exp = journals.find((j) => j.id === `${REGISTER_PREFIX}SI-202607-3`)!;
    expect(exp.lines.map((l) => l.account)).toEqual(["1310", "4010"]);
  });

  it("swaps the sides for the credit note", () => {
    const cn = journals.find((j) => j.id === `${REGISTER_PREFIX}CN-202608-1`)!;
    expect(cn.lines.find((l) => l.account === "1310")!.credit)
      .toBe(420_000n);
    expect(cn.lines.find((l) => l.account === "4010")!.debit)
      .toBe(400_000n);
    expect(cn.lines.find((l) => l.account === "2310")!.debit)
      .toBe(20_000n);
  });

  it("leaves out a zero VAT line", () => {
    const row = SALES.find((x) => x.treatment === "exempt")!;
    expect(registerLines(row).map((l) => l.account)).toEqual(["1310",
      "4010"]);
  });
});
