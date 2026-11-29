import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  buildBalanceSheet,
  buildCashView,
  buildChecklist,
  buildProfitAndLoss,
  buildTrialBalance,
  docToRows,
  profitAndLossDoc,
  runLines,
  trialBalanceDoc,
  vatState,
  type AccountFact,
  type AccountSums,
  type CloseFacts,
} from "../src/index";

const f = (code: string, type: AccountFact["type"],
  accountClass: AccountFact["accountClass"] = "normal"): AccountFact => ({
  code, name: `Account ${code}`, nameAr: "حساب", type, accountClass,
  normalSide: type === "asset" || type === "expense" ? "debit" : "credit",
  contra: false, wrongSide: "show" });

const FACTS: AccountFact[] = [f("1010", "asset"),
  f("1090", "asset", "clearing"), f("2010", "liability"),
  f("2110", "liability", "pay-confidential"), f("3010", "equity"),
  f("4010", "income"), f("5010", "expense", "pay-confidential"),
  f("6120", "expense")];
const CLASS = new Map(FACTS.map((x) => [x.code, x.accountClass]));
const CODES = FACTS.map((x) => x.code);

interface Line { account: string; debit: bigint; credit: bigint }
interface Journal { date: string; lines: Line[] }

/** An independent reading of the lines: the reference the builders meet. */
function sumsOf(js: readonly Journal[], from: string | null, to: string,
  canSeePay: boolean): AccountSums[] {
  const by = new Map<string, AccountSums>();
  for (const j of js) {
    if (j.date > to) continue;
    const hidden = !canSeePay && j.lines.some((l) =>
      CLASS.get(l.account) === "pay-confidential");
    const before = from !== null && j.date < from;
    for (const l of j.lines) {
      const s = by.get(l.account) ?? { code: l.account, openingDebit: 0n,
        openingCredit: 0n, debit: 0n, credit: 0n, maskedBefore: 0,
        maskedIn: 0 };
      if (before) {
        s.openingDebit += l.debit;
        s.openingCredit += l.credit;
        if (hidden) s.maskedBefore += 1;
      } else {
        s.debit += l.debit;
        s.credit += l.credit;
        if (hidden) s.maskedIn += 1;
      }
      by.set(l.account, s);
    }
  }
  return [...by.values()];
}

const account = fc.constantFrom(...CODES);
const amount = fc.bigInt({ min: 1n, max: 5_000_000_00n });
const date = fc.integer({ min: 0, max: 89 }).map((d) =>
  new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10));

const journal: fc.Arbitrary<Journal> = fc.record({ date,
  debits: fc.array(fc.tuple(account, amount), { minLength: 1,
    maxLength: 3 }),
  credit: fc.tuple(account, account, fc.integer({ min: 1, max: 99 })) })
  .map(({ date: d, debits, credit }) => {
    const total = debits.reduce((a, [, n]) => a + n, 0n);
    const first = total * BigInt(credit[2]) / 100n;
    const parts = first > 0n && first < total
      ? [[credit[0], first], [credit[1], total - first]] as const
      : [[credit[0], total]] as const;
    return { date: d, lines: [...debits.map(([a, n]): Line =>
      ({ account: a, debit: n, credit: 0n })),
    ...parts.map(([a, n]): Line => ({ account: a, debit: 0n,
      credit: n }))] };
  });

const ledger = fc.array(journal, { minLength: 1, maxLength: 12 });
const END = "2026-03-31";
const RUNS = { numRuns: 300 };

describe("trial balance", () => {
  it("balances, and its totals are the sums of the lines", () => {
    fc.assert(fc.property(ledger, (js) => {
      const t = buildTrialBalance(FACTS, sumsOf(js, null, END, true), true);
      const all = js.flatMap((j) => j.lines);
      const d = all.reduce((a, l) => a + l.debit, 0n);
      const c = all.reduce((a, l) => a + l.credit, 0n);
      expect(t.balanced).toBe(true);
      expect(t.totals.debit).toBe(d);
      expect(t.totals.credit).toBe(c);
      expect(t.totals.closing).toBe(0n);
    }), RUNS);
  });

  it("a window splits the balance into opening and movement", () => {
    fc.assert(fc.property(ledger, (js) => {
      const t = buildTrialBalance(FACTS,
        sumsOf(js, "2026-02-01", END, true), true);
      const whole = buildTrialBalance(FACTS, sumsOf(js, null, END, true),
        true);
      expect(t.totals.closing).toBe(whole.totals.closing);
      for (const r of t.rows) {
        const w = whole.rows.find((x) => x.accountCode === r.accountCode)!;
        expect(r.closing).toBe(w.closing);
      }
    }), RUNS);
  });

  it("a reversal nets every account to zero", () => {
    fc.assert(fc.property(journal, (j) => {
      const back: Journal = { date: "2026-03-30", lines: j.lines.map((l) =>
        ({ account: l.account, debit: l.credit, credit: l.debit })) };
      const t = buildTrialBalance(FACTS, sumsOf([j, back], null, END,
        true), true);
      for (const r of t.rows) expect(r.closing).toBe(0n);
    }), RUNS);
  });
});

describe("masking", () => {
  /** The same ledger with every pay journal's amounts scaled. */
  const scaled = (js: Journal[], k: bigint): Journal[] => js.map((j) =>
    j.lines.some((l) => CLASS.get(l.account) === "pay-confidential")
      ? { ...j, lines: j.lines.map((l) => ({ ...l, debit: l.debit * k,
        credit: l.credit * k })) } : j);

  it("no figure of a pay journal reaches a reader without the grant",
    () => {
      fc.assert(fc.property(ledger, fc.bigInt({ min: 2n, max: 9n }),
        (js, k) => {
          const a = scaled(js, 1n);
          const b = scaled(js, k);
          const view = (x: Journal[]) => {
            const s = sumsOf(x, "2026-02-01", END, false);
            return { tb: buildTrialBalance(FACTS, s, false),
              pl: buildProfitAndLoss(FACTS, s, false),
              bs: buildBalanceSheet(FACTS, sumsOf(x, null, END, false),
                false),
              cash: buildCashView(FACTS.filter((x2) => x2.code === "1090"
                || x2.code === "1010"), s, [], false) };
          };
          expect(view(b)).toEqual(view(a));
        }), RUNS);
    });

  it("one staff-cost row stands for every pay account", () => {
    const js: Journal[] = [{ date: "2026-03-01", lines: [
      { account: "5010", debit: 100n, credit: 0n },
      { account: "2110", debit: 0n, credit: 100n }] }];
    const t = buildTrialBalance(FACTS, sumsOf(js, null, END, false),
      false);
    expect(t.rows).toHaveLength(1);
    expect(t.rows[0]).toMatchObject({ accountCode: null, masked: true,
      closing: null });
    expect(t.totals).toEqual({ opening: null, debit: null, credit: null,
      closing: null });
    expect(t.balanced).toBe(true);
  });

  it("an ordinary account in a pay journal is hidden too", () => {
    const js: Journal[] = [{ date: "2026-03-01", lines: [
      { account: "5010", debit: 100n, credit: 0n },
      { account: "1090", debit: 0n, credit: 100n }] },
    { date: "2026-03-02", lines: [
      { account: "6120", debit: 7n, credit: 0n },
      { account: "1010", debit: 0n, credit: 7n }] }];
    const t = buildTrialBalance(FACTS, sumsOf(js, null, END, false),
      false);
    const row = (c: string) => t.rows.find((r) => r.accountCode === c)!;
    expect(row("1090").closing).toBeNull();
    expect(row("6120").closing).toBe(7n);
    expect(t.totals.closing).toBeNull();
  });

  it("a holder sees everything", () => {
    const js: Journal[] = [{ date: "2026-03-01", lines: [
      { account: "5010", debit: 100n, credit: 0n },
      { account: "2110", debit: 0n, credit: 100n }] }];
    const pl = buildProfitAndLoss(FACTS, sumsOf(js, null, END, true), true);
    expect(pl.result).toBe(-100n);
  });
});

describe("statements", () => {
  it("the balance sheet balances with the result to date", () => {
    fc.assert(fc.property(ledger, (js) => {
      const b = buildBalanceSheet(FACTS, sumsOf(js, null, END, true), true);
      expect(b.balanced).toBe(true);
      expect(b.assets.total).toBe(b.liabilitiesAndEquity);
    }), RUNS);
  });

  it("the profit and loss result is income minus expenses", () => {
    fc.assert(fc.property(ledger, (js) => {
      const p = buildProfitAndLoss(FACTS, sumsOf(js, null, END, true),
        true);
      expect(p.result).toBe(p.income.total! - p.expenses.total!);
    }), RUNS);
  });
});

describe("running balance", () => {
  const line = fc.record({ debit: amount, credit: amount,
    hidden: fc.boolean() });
  it("is the prefix sum until a hidden line, then null", () => {
    fc.assert(fc.property(fc.array(line, { maxLength: 20 }), (ls) => {
      const out = runLines(0n, ls);
      let sum = 0n;
      let seen = false;
      ls.forEach((l, i) => {
        seen ||= l.hidden;
        sum += l.debit - l.credit;
        expect(out[i]!.balance).toBe(seen ? null : sum);
        expect(out[i]!.debit).toBe(l.hidden ? null : l.debit);
      });
    }), RUNS);
  });
  it("a hidden opening stays hidden", () => {
    expect(runLines(null, [{ debit: 1n, credit: 0n, hidden: false }])[0]!
      .balance).toBeNull();
  });
});

describe("documents", () => {
  it("no money cell carries a minus sign (the CSV writer guards it)", () => {
    fc.assert(fc.property(ledger, fc.boolean(), (js, see) => {
      const t = buildTrialBalance(FACTS, sumsOf(js, null, END, see), see);
      const rows = docToRows(trialBalanceDoc({ subtitle: "x", meta: [] }, t));
      for (const r of rows) for (const c of r) expect(c.startsWith("-"))
        .toBe(false);
    }), RUNS);
  });
});

describe("documents of a hidden result", () => {
  it("a hidden result is blank, never a No", () => {
    const js: Journal[] = [{ date: "2026-03-01", lines: [
      { account: "5010", debit: 100n, credit: 0n },
      { account: "2110", debit: 0n, credit: 100n }] }];
    const pl = buildProfitAndLoss(FACTS, sumsOf(js, null, END, false),
      false);
    const rows = docToRows(profitAndLossDoc({ subtitle: "x", meta: [] },
      pl));
    expect(rows).toContainEqual(["Result is a loss", ""]);
    expect(rows).toContainEqual(["Result", ""]);
  });
});

describe("close checklist", () => {
  const facts = (over: Partial<CloseFacts> = {}): CloseFacts => ({
    unpostedEvents: 0, openExceptions: 0, waitingDrafts: 0,
    waitingCloses: 0, lockExceptions: 0, clearingWrongSide: 0,
    statementLines: null, vat: vatState({ mode: "sub-ledger", emirate: null,
      periodStart: "2026-03-01", periodEnd: "2026-03-31", lines: [] }),
    ...over });

  it("says not available, never zero, for what it cannot count", () => {
    const items = buildChecklist(facts());
    const get = (id: string) => items.find((i) => i.id === id)!;
    expect(get("statement-lines")).toMatchObject({ status: "unavailable",
      count: null });
    expect(get("month-end-journals").status).toBe("unavailable");
    expect(get("vat-period").status).toBe("not-applicable");
    expect(get("unposted-events")).toMatchObject({ status: "ok",
      count: 0 });
  });

  it("an open item is attention; what stops a close blocks", () => {
    const items = buildChecklist(facts({ unpostedEvents: 2,
      clearingWrongSide: 1, waitingCloses: 1, lockExceptions: 1,
      provisionDifferences: 1 }));
    expect(items.filter((i) => i.blocks).map((i) => i.id).sort())
      .toEqual(["clearing-wrong-side", "provision-tie-out",
        "unposted-events"]);
    expect(items[0]).toMatchObject({ status: "attention", count: 2 });
  });

  it("each blocking count blocks on its own, and zero never does", () => {
    for (const k of ["unpostedEvents", "openExceptions",
      "clearingWrongSide", "provisionDifferences"] as const) {
      expect(buildChecklist(facts({ [k]: 1 })).some((i) => i.blocks))
        .toBe(true);
      expect(buildChecklist(facts({ [k]: 0 })).some((i) => i.blocks))
        .toBe(false);
    }
    expect(buildChecklist(facts()).find((i) => i.id ===
      "provision-tie-out")).toMatchObject({ status: "unavailable",
      blocks: false });
  });

  it("a hidden amount makes the wrong-side count unavailable", () => {
    const items = buildChecklist(facts({ clearingWrongSide: null }));
    expect(items.find((i) => i.id === "clearing-wrong-side"))
      .toMatchObject({ status: "unavailable", count: null });
  });

  it("no item claims the period is ready or compliant", () => {
    const text = JSON.stringify(buildChecklist(facts({
      unpostedEvents: 1, statementLines: 3 }))).toLowerCase();
    for (const word of ["compliant", "ready", "filing", "certified"]) {
      expect(text).not.toContain(word);
    }
  });
});

describe("the VAT state of a period", () => {
  const base = { emirate: "dubai", periodStart: "2026-03-01",
    periodEnd: "2026-03-31" } as const;
  const line = (over: object = {}) => ({ id: "l1", direction: "output",
    side: "credit", treatment: "standard", signed: -10_000n, vat: 500n,
    decided: false, ...over }) as const;

  it("a sub-ledger entity keeps an analysis, not a return", () => {
    const v = vatState({ ...base, mode: "sub-ledger", lines: [line()] });
    expect(v).toMatchObject({ status: "not-applicable", lineCount: 1 });
  });

  it("a books entity with no tax lines says so", () => {
    expect(vatState({ ...base, mode: "books", lines: [] }).status)
      .toBe("no-vat-lines");
  });

  it("an undetermined code needs a person first", () => {
    const v = vatState({ ...base, mode: "books",
      lines: [line({ treatment: "undetermined" })] });
    expect(v).toMatchObject({ status: "needs-input",
      undeterminedCount: 1 });
  });

  it("a sale with its emirate waits only for the FTA boxes", () => {
    const v = vatState({ ...base, mode: "books", lines: [line()] });
    expect(v.status).toBe("awaiting-fta-entry");
    expect(new Set(v.problems.map((p) => p.code)))
      .toEqual(new Set(["FTA_BOX_NOT_ENTERED"]));
    expect(v.unverified).toContain("VAT201_LAYOUT_2021_GUIDE");
  });

  it("a purchase nobody decided is open input", () => {
    const v = vatState({ ...base, mode: "books", lines: [line({
      direction: "input", side: "debit", signed: 10_000n })] });
    expect(v.status).toBe("needs-input");
    expect(v.problems.map((p) => p.code)).toContain("INPUT_TAX_UNDECIDED");
  });
});
