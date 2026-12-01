import { describe, expect, it } from "vitest";
import { ledgerFils } from "@payroll/engine";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { buildLedger, trialOf, type Sources } from "../../src/ledger/derive";
import {
  keyState,
  LEDGER_INITIAL,
  reduceLedger,
  whyNot,
  type LedgerDraftEvent,
  type LedgerEvent,
  type LedgerSlice,
} from "../../src/ledger/state";
import { ctView } from "../../src/taxreturns/ct";
import {
  provisionDraft,
  provisionKey,
  provisionOf,
} from "../../src/taxreturns/provision";

/**
 * The corporate tax register against the posted ledger, and the tax
 * provision posted through the ledger's own journal engine: one journal
 * per tax period, signed once, refused in a closed month, balanced, and
 * not offered in the bank book (8010 is books mode only). Journals are
 * built from the ledger's own log: HR prepares, the General manager
 * signs. Amounts are fictional.
 */
const d = buildDemoData();
const AS_OF = d.payCalendar().asOf;
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");

const SOURCES: Omit<Sources, "log"> = { today: AS_OF, mode: "B",
  run: "2026-10", runSigned: false, payLines: null, headcounts: new Map(),
  settlements: [], claims: [], recon: { loaded: false, signed: false,
    file: null } };

const ledgerOf = (log: readonly LedgerEvent[]) =>
  buildLedger({ ...SOURCES, log });

const logged = (s: LedgerSlice, e: LedgerDraftEvent): LedgerSlice =>
  reduceLedger(s, { type: "ledger-log", event: e });

/** A manual journal: Dr one account, Cr another, in fils. */
const prepare = (date: string, rows: [string, bigint, bigint][]):
  LedgerDraftEvent => ({ kind: "j-prepare", by: hr, on: AS_OF, date,
    memo: "Sample", reason: "Sample journal",
    lines: rows.map(([account, debit, credit]) => ({ account,
      debit: ledgerFils(debit), credit: ledgerFils(credit), note: "" })) });

const decide = (of: number, verdict: "sign" | "decline", by = gm,
  note = ""): LedgerDraftEvent => ({ kind: "j-decide", of, verdict, note,
  by, on: AS_OF });

/** Prepared by HR and signed by the General manager, AED to fils. */
function post(s: LedgerSlice, date: string, debit: string, credit: string,
  aed: bigint): LedgerSlice {
  const of = s.nextLedger;
  const fils = aed * 100n;
  const p = logged(s, prepare(date, [[debit, fils, 0n],
    [credit, 0n, fils]]));
  return logged(p, decide(of, "sign"));
}

/** Two sales and one office expense, all in the open tax period. */
const sample = (): LedgerSlice => {
  let s = post(LEDGER_INITIAL, "2026-10-05", "1010", "4010", 1_200_000n);
  s = post(s, "2026-10-20", "1010", "4010", 300_000n);
  return post(s, "2026-10-12", "6670", "1010", 200_000n);
};

const WORDS = { memo: "Corporate tax provision",
  reason: "Tax to date for the period", debit: "Corporate tax expense",
  credit: "Accrued expenses" };

describe("the register equals the ledger", () => {
  it("the register equals the ledger for a sample period", () => {
    const journals = ledgerOf(sample().ledgerLog).journals;
    const v = ctView(journals, INITIAL.taxReturns, AS_OF);
    // Independent sums over the posted lines: 4010 is credit less debit,
    // 6670 is debit less credit.
    const sum = (code: string) => journals.flatMap((j) => j.lines)
      .filter((l) => l.account === code)
      .reduce((n, l) => ({ debit: n.debit + l.debit,
        credit: n.credit + l.credit }), { debit: 0n, credit: 0n });
    const sales = sum("4010");
    const office = sum("6670");
    const income = sales.credit - sales.debit;
    const expense = office.debit - office.credit;
    expect(income).toBe(150_000_000n);
    expect(expense).toBe(20_000_000n);
    expect(v.incomeTotal).toBe(income);
    expect(v.expenseTotal).toBe(expense);
    expect(v.profit).toBe(income - expense);
    expect(v.income.map((x) => x.code)).toEqual(["4010"]);
    expect(v.expenses.map((x) => x.code)).toEqual(["6670"]);
  });
});

describe("the tax provision", () => {
  const journals = ledgerOf(sample().ledgerLog).journals;
  const v = ctView(journals, INITIAL.taxReturns, AS_OF);
  const amount = v.result.taxAfterRelief!;
  const draft = provisionDraft(v, AS_OF, amount, WORDS);
  const ask = (): LedgerDraftEvent => ({ kind: "j-prepare", by: hr,
    on: AS_OF, ...draft });

  it("a provision posts once", () => {
    const base = sample();
    expect(amount > 0n).toBe(true);
    expect(whyNot(base.ledgerLog, ask())).toBeNull();
    // The proposal waits for a second person.
    const first = logged(base, ask());
    expect(first.ledgerLog.length).toBe(base.ledgerLog.length + 1);
    expect(keyState(first.ledgerLog, provisionKey(v.period.start)).state)
      .toBe("waiting");
    expect(whyNot(first.ledgerLog, ask())).toBe("already-proposed");
    expect(logged(first, ask())).toBe(first);
    // Signed by a second person: one journal, man:<seq>.
    const of = base.nextLedger;
    const signed = logged(first, decide(of, "sign"));
    const posted = ledgerOf(signed.ledgerLog).journals
      .filter((j) => j.id === `man:${of}`);
    expect(posted.length).toBe(1);
    expect(provisionOf(v, signed.ledgerLog, ledgerOf(signed.ledgerLog)
      .journals, "B").kind).toBe("signed");
    expect(whyNot(signed.ledgerLog, ask())).toBe("already-proposed");
    expect(logged(signed, ask())).toBe(signed);
    // A declined proposal may be made again.
    const declined = logged(logged(base, ask()),
      decide(base.nextLedger, "decline", gm, "Not this year"));
    expect(keyState(declined.ledgerLog, provisionKey(v.period.start))
      .state).toBe("declined");
    expect(whyNot(declined.ledgerLog, ask())).toBeNull();
    const again = logged(declined, ask());
    expect(again.ledgerLog.length).toBe(declined.ledgerLog.length + 1);
  });

  it("a closed period refuses the provision", () => {
    const late = { ...ask(), date: "2026-09-15" };
    expect(whyNot(sample().ledgerLog, late)).toBe("closed-month");
    expect(logged(LEDGER_INITIAL, late)).toBe(LEDGER_INITIAL);
  });

  it("the balance holds", () => {
    const base = sample();
    const of = base.nextLedger;
    const signed = logged(logged(base, ask()), decide(of, "sign"));
    const all = ledgerOf(signed.ledgerLog).journals;
    const prov = all.find((j) => j.id === `man:${of}`)!;
    const dr = prov.lines.reduce((n, l) => n + l.debit, 0n);
    const cr = prov.lines.reduce((n, l) => n + l.credit, 0n);
    expect(dr).toBe(cr);
    expect(dr).toBe(amount);
    expect(prov.lines.map((l) => l.account)).toEqual(["8010", "2020"]);
    const dAll = all.flatMap((j) => j.lines).reduce((n, l) => n + l.debit,
      0n);
    const cAll = all.flatMap((j) => j.lines).reduce((n, l) => n + l.credit,
      0n);
    expect(dAll).toBe(cAll);
    expect(trialOf(all, "B", true).balanced).toBe(true);
  });

  it("not available in the bank book", () => {
    expect(provisionOf(v, [], journals, "S").kind).toBe("not-available");
    expect(provisionOf(v, [], journals, "B").kind).toBe("open");
  });

  it("a provision with no tax is not proposed", () => {
    const none = ctView([], INITIAL.taxReturns, AS_OF);
    expect(none.result.taxAfterRelief ?? 0n).toBe(0n);
    expect(provisionOf(none, [], [], "B").kind).toBe("nothing");
  });
});
