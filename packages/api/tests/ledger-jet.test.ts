import { describe, expect, it } from "vitest";
import { journalTestFindings, toJetEntry } from "../src/ledger/reports/jet";
import type { ReportScope } from "../src/ledger/reports/scope";

const row = (o: Record<string, unknown> = {}) => ({ id: "j1", number: "7",
  entry_date: "2026-06-12", posting_date: "2026-06-13",
  created_at: "2026-06-13 06:00:00+00", origin: "manual", created_by: "u1",
  prepared_by: null, memo: "Accrual of June rent for the yard",
  total_debit: "5000000", ...o });

function scope(rows: unknown[], canSeePay = true): {
  s: ReportScope; calls: unknown[][] } {
  const calls: unknown[][] = [];
  const tx = { query: async (_sql: string, params: unknown[] = []) => {
    calls.push(params);
    return rows;
  } };
  const s = { tx, p: { companyId: "c1", entityId: "en1" },
    head: { seq: 42, hash: "h" }, canSeePay, now: "2026-12-01T08:00:00.000Z",
    today: "2026-12-01", mode: "books", emirate: null } as unknown as
    ReportScope;
  return { s, calls };
}

const q = { from: "2026-01-01", to: "2026-12-31",
  company: { yearEnd: "2026-12-31", holidays: {} },
  settings: { weekendPattern: "sat-sun" } };

describe("journal test findings", () => {
  it("turns a ledger row into a test entry", () => {
    const e = toJetEntry(row());
    expect(e.manual).toBe(true);
    expect(e.total).toBe(5000000n);
    expect(e.createdAt).toBe("2026-06-13T06:00:00.000Z");
  });
  it("reads up to the report head and returns findings", async () => {
    const { s, calls } = scope([row()]);
    const found = await journalTestFindings(s, q);
    expect(calls[0]).toEqual(["c1", "en1", 42, "2026-01-01", "2026-12-31"]);
    expect(found.map((f) => f.code)).toEqual(["POSTED_ON_WEEKEND",
      "RARE_PREPARER", "ROUND_AMOUNT"]);
  });
  it("refuses a reader without the pay-cost view", async () => {
    const { s } = scope([row()], false);
    await expect(journalTestFindings(s, q)).rejects.toThrow(/view-pay-cost/);
  });
  it("refuses to run without the company's weekend pattern", async () => {
    const { s } = scope([row()]);
    await expect(journalTestFindings(s, { ...q, settings: {} }))
      .rejects.toThrow(/unsourced/);
  });
});
