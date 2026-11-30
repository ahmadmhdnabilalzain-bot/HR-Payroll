// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Journal } from "../../src/ledger/derive";
import { trialRowExplain, trialTotalExplain }
  from "../../src/ledger/trialExplain";
import { say as sayWord } from "../../src/ledger/words";

/**
 * The trial balance's workings add up to the figures the table shows:
 * a column total is the sum of its accounts, and a row's working is
 * the sum of that account's journal lines.
 */
const sayEn = (k: Parameters<typeof sayWord>[1],
  v?: Record<string, string | number>) => sayWord("en", k, v);

const j = (number: string, lines: [string, bigint, bigint][]): Journal =>
  ({ number, memo: "memo", postingDate: "2026-10-31",
    lines: lines.map(([account, debit, credit], no) => ({ no, account,
      debit, credit, department: null, note: "" })) }) as unknown as Journal;

const journals = [j("PR-0001", [["5010", 1000n, 0n], ["2110", 0n, 1000n]]),
  j("PR-0002", [["5010", 250n, 0n], ["2110", 0n, 250n]])];

const tb = { balanced: true, totals: { debit: 1250n, credit: 1250n },
  rows: [{ accountCode: "5010", name: "Salaries", debit: 1250n,
    credit: null, closing: 1250n },
  { accountCode: "2110", name: "Payable", debit: null, credit: 1250n,
    closing: -1250n }] } as never;

describe("trial balance workings", () => {
  it("reads the same in English and Arabic", () => {
    for (const k of ["t.ex.debit", "t.ex.credit", "t.ex.total",
      "t.ex.row", "t.ex.rule", "t.ex.notComputed", "t.ex.scope"] as const) {
      expect(sayWord("en", k, { account: "x" })).not.toBe("");
      expect(sayWord("ar", k, { account: "x" })).not.toBe("");
    }
  });

  it("adds a column total from its accounts, exactly", () => {
    for (const side of ["debit", "credit"] as const) {
      const e = trialTotalExplain(sayEn, tb, side, (c) => c);
      expect(e.result.value).toEqual({ kind: "money", fils: 1250n });
      expect(e.steps.length).toBe(2);
    }
  });

  it("adds one account's side from its journal lines", () => {
    const e = trialRowExplain(sayEn, journals, "5010", "debit", (c) => c);
    expect(e.id).toBe("ledger-trial:5010:debit");
    expect(e.result.value).toEqual({ kind: "money", fils: 1250n });
    // Two journal lines, then the total.
    expect(e.steps.length).toBe(3);
    const c = trialRowExplain(sayEn, journals, "2110", "credit",
      (x) => x);
    expect(c.result.value).toEqual({ kind: "money", fils: 1250n });
  });
});
