import type { RecurTemplate } from "@payroll/engine";
import { checkBalanced, ledgerFils, recurProblem }
  from "@payroll/engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { recurringAudit } from "../../src/books/recurring/audit";
import { RECURRING_SEED, recurringSeed } from "../../src/books/recurring/seed";
import { recurStates } from "../../src/books/recurring/rules";
import { BOOKS_INITIAL, reduceBooks } from "../../src/books/state";
import { accountOf } from "../../src/ledger/accounts";

const templateOf = (e: (typeof RECURRING_SEED)[number]): RecurTemplate =>
  (e as unknown as { template: RecurTemplate }).template;
const saveOf = (t: RecurTemplate) => ({ kind: "recurring-save" as const,
  template: t, by: "emp-028", on: "2026-10-31" });
const NEW: RecurTemplate = { id: "rt-new", name: "Printing",
  memo: "Printing and stationery", reason: "Booked by hand each quarter",
  frequency: "quarterly", start: "2027-03", end: null, dayRule: "last",
  lines: [
    { account: "6670", debit: ledgerFils(10_000n),
      credit: ledgerFils(0n), note: "" },
    { account: "2020", debit: ledgerFils(0n),
      credit: ledgerFils(10_000n), note: "" },
  ] };

afterEach(() => { vi.unstubAllGlobals(); });

describe("the seed is shown for one company only", () => {
  it("shows for Zarqan's default story, and for no other company", () => {
    vi.stubGlobal("location", { search: "" });
    expect(recurringSeed()).toHaveLength(2);
    vi.stubGlobal("location", { search: "?tenant=zarqan" });
    expect(recurringSeed()).toHaveLength(2);
    expect(recurStates([]).map((x) => x.template.id)).toEqual([
      "rt-seed-dep", "rt-seed-chg"]);
    for (const other of ["najma", "mirsal", "elnilein"]) {
      vi.stubGlobal("location", { search: `?tenant=${other}` });
      expect([other, recurringSeed()]).toEqual([other, []]);
      expect([other, recurStates([])]).toEqual([other, []]);
    }
  });
});

describe("the seed and the books log cannot collide", () => {
  it("is never written into the log and carries no real number", () => {
    expect(BOOKS_INITIAL.booksLog).toEqual([]);
    expect(RECURRING_SEED.every((e) => e.seq === 0)).toBe(true);
  });

  it("numbers a template saved after the seed from 1, in order", () => {
    const s = reduceBooks({ ...BOOKS_INITIAL }, { type: "books-log",
      event: saveOf(NEW) });
    expect(s.booksLog.map((e) => e.seq)).toEqual([1]);
    expect(recurStates(s.booksLog).map((x) => x.template.id)).toEqual([
      "rt-seed-dep", "rt-seed-chg", "rt-new"]);
  });

  it("a template saved under a seeded id replaces the seed, once", () => {
    const over = { ...NEW, id: "rt-seed-dep", name: "Depreciation (edited)" };
    const s = reduceBooks({ ...BOOKS_INITIAL }, { type: "books-log",
      event: saveOf(over) });
    const states = recurStates(s.booksLog);
    expect(states.map((x) => x.template.id)).toEqual(["rt-seed-dep",
      "rt-seed-chg"]);
    expect(states[0]!.template.name).toBe("Depreciation (edited)");
  });

  it("the audit line for a real save names only that template", () => {
    const make = (action: string, area: "pay", subject: { kind: string;
      id: string; label: string }, summary: string) =>
      ({ action, area, actorId: "emp-028", on: "2026-10-31", subject,
        summary });
    const a = recurringAudit({ kind: "recurring-save", template: NEW },
      make as never, "HR");
    expect(JSON.stringify(a)).toContain("Printing");
    expect(JSON.stringify(a)).not.toMatch(/Depreciation|Account charges/);
  });
});

describe("the seed's accounts and journals", () => {
  it("uses accounts in the chart, and each template balances", () => {
    const accounts = new Set<string>();
    for (const e of RECURRING_SEED) {
      const t = templateOf(e);
      expect(recurProblem(t)).toBeNull();
      expect(() => checkBalanced(t.lines)).not.toThrow();
      for (const l of t.lines) {
        expect(accountOf(l.account)).toBeDefined();
        accounts.add(l.account);
      }
    }
    expect([...accounts].sort()).toEqual(["1215", "2020", "6130", "6310"]);
  });
});
