import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  LEDGER_MAX_FILS,
  SEAL_VERSION,
  checkBalanced,
  ledgerFils,
  sealBody,
  swapSides,
  type LedgerFils,
  type SealHeader,
  type SealLine,
} from "../src/ledger";

const code = (c: string) => expect.objectContaining({ code: c });
const L = (n: bigint): LedgerFils => ledgerFils(n);
const dr = (n: bigint) => ({ debit: L(n), credit: L(0n) });
const cr = (n: bigint) => ({ debit: L(0n), credit: L(n) });

describe("checkBalanced", () => {
  it("returns the total of a balanced journal", () => {
    expect(checkBalanced([dr(10_000n), cr(4_000n), cr(6_000n)]))
      .toBe(10_000n);
  });

  it("refuses fewer than two lines", () => {
    expect(() => checkBalanced([])).toThrow(code("JOURNAL_TOO_FEW_LINES"));
    expect(() => checkBalanced([dr(5n)]))
      .toThrow(code("JOURNAL_TOO_FEW_LINES"));
  });

  it("refuses unequal sides", () => {
    expect(() => checkBalanced([dr(100n), cr(99n)]))
      .toThrow(code("JOURNAL_UNBALANCED"));
  });

  it("refuses a line with both sides, neither side or a negative", () => {
    const both = { debit: L(5n), credit: L(5n) };
    const none = { debit: L(0n), credit: L(0n) };
    const neg = { debit: L(-5n), credit: L(0n) };
    for (const bad of [both, none, neg]) {
      expect(() => checkBalanced([bad, cr(5n)]))
        .toThrow(code("JOURNAL_LINE_SIDES"));
    }
  });

  it("throws on overflow instead of wrapping", () => {
    expect(() => checkBalanced([dr(LEDGER_MAX_FILS), dr(1n),
      cr(LEDGER_MAX_FILS), cr(1n)])).toThrow(code("LEDGER_OVERFLOW"));
  });

  it("accepts the 64-bit edge", () => {
    expect(checkBalanced([dr(LEDGER_MAX_FILS), cr(LEDGER_MAX_FILS)]))
      .toBe(LEDGER_MAX_FILS);
  });

  it("property: any split of a total balances, any nudge does not",
    () => {
      fc.assert(fc.property(
        fc.array(fc.bigInt({ min: 1n, max: 10n ** 9n }),
          { minLength: 1, maxLength: 8 }),
        (parts) => {
          const total = parts.reduce((a, p) => a + p, 0n);
          const lines = [dr(total), ...parts.map(cr)];
          if (lines.length < 2) return true;
          expect(checkBalanced(lines)).toBe(total);
          expect(() => checkBalanced([dr(total + 1n), ...parts.map(cr)]))
            .toThrow(code("JOURNAL_UNBALANCED"));
          return true;
        }));
    });
});

describe("swapSides", () => {
  it("swaps debit and credit and keeps the rest", () => {
    const lines = [{ ...dr(7n), account: "6410" },
      { ...cr(7n), account: "1090" }];
    expect(swapSides(lines)).toEqual([
      { debit: 0n, credit: 7n, account: "6410" },
      { debit: 7n, credit: 0n, account: "1090" }]);
  });

  it("a swapped journal still balances to the same total", () => {
    fc.assert(fc.property(fc.bigInt({ min: 1n, max: 10n ** 12n }), (n) => {
      const lines = [dr(n), cr(n)];
      expect(checkBalanced(swapSides(lines))).toBe(checkBalanced(lines));
    }));
  });
});

const HEADER: SealHeader = {
  journalId: "j1", companyId: "c1", entityId: "e1", series: "GJ",
  number: 7n, entryDate: "2026-03-02", postingDate: "2026-03-02",
  originalPeriod: null, currency: "AED", origin: "system",
  sourceType: "pay-run", sourceId: "r1", ruleId: null, ruleVersion: null,
  reversesId: null, memo: null, fileIds: ["f2", "f1"], createdBy: "u1",
  preparedBy: null, signedOffBy: null,
  createdAt: "2026-03-02T08:00:00.000Z", lineCount: 2,
  totalDebit: L(10_000n), detailDigest: null, chainSeq: 3n };

const line = (no: number, account: string, d: bigint, c: bigint)
  : SealLine => ({ lineNo: no, accountCode: account, debit: L(d),
  credit: L(c), accountClass: "normal", sourceType: "pay-run",
  sourceId: "r1", departmentId: null, employeeRef: null, projectId: null,
  businessLine: null, taxCode: null, vatAmount: null, taxDecidedBy: null });

const LINES = [line(1, "6410", 10_000n, 0n), line(2, "1090", 0n, 10_000n)];

describe("sealBody", () => {
  it("is a versioned fixed-order text", () => {
    const body = JSON.parse(sealBody(HEADER, LINES)) as unknown[];
    expect(body[0]).toBe(`ledger-journal/v${SEAL_VERSION}`);
    expect(body[5]).toBe("7");
    expect(body[17]).toEqual(["f1", "f2"]);
    expect(body[23]).toBe("10000");
  });

  it("does not depend on the order lines or file ids arrive in", () => {
    expect(sealBody(HEADER, [...LINES].reverse()))
      .toBe(sealBody({ ...HEADER, fileIds: ["f1", "f2"] }, LINES));
  });

  it("changes when any covered field changes", () => {
    const base = sealBody(HEADER, LINES);
    const headers: Partial<SealHeader>[] = [{ memo: "x" },
      { postingDate: "2026-03-03" }, { originalPeriod: "2026-02" },
      { ruleId: "r" }, { ruleVersion: 2 }, { reversesId: "j0" },
      { detailDigest: "ab" }, { chainSeq: 4n }, { number: 8n },
      { signedOffBy: "u2" }, { preparedBy: "u3" }, { sourceId: "r2" },
      { fileIds: ["f1"] }, { createdAt: "2026-03-02T08:00:00.001Z" },
      { totalDebit: L(10_001n) }, { lineCount: 3 }];
    for (const h of headers) {
      expect(sealBody({ ...HEADER, ...h }, LINES), Object.keys(h).join())
        .not.toBe(base);
    }
    const lines: Partial<SealLine>[] = [{ accountCode: "6420" },
      { debit: L(9_999n) }, { accountClass: "tax" }, { taxCode: "S" },
      { vatAmount: L(5n) }, { departmentId: "d" }, { employeeRef: "e" },
      { taxDecidedBy: "u" }, { businessLine: "life" }];
    for (const patch of lines) {
      const changed = [{ ...LINES[0]!, ...patch }, LINES[1]!];
      expect(sealBody(HEADER, changed), Object.keys(patch).join())
        .not.toBe(base);
    }
  });
});
