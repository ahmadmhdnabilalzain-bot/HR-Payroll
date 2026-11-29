import { ledgerFils, swapSides } from "@payroll/engine";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ACCOUNTS, accountsFor } from "../../src/ledger/accounts";
import { buildLedger, trialOf, type Sources }
  from "../../src/ledger/derive";
import { statusesOf, type PeriodItem } from "../../src/ledger/periods";
import { LEDGER_INITIAL, reduceLedger, whyUnbalanced,
  type DraftLine, type LedgerDraftEvent, type LedgerEvent,
  type LedgerSlice } from "../../src/ledger/state";
import { findMoney } from "../../src/ui/moneyScan";

/**
 * The balance invariant, as properties: whatever people book, a
 * journal posts only when debits equal credits, a reversal nets it to
 * nothing, and the trial balance of everything posted balances.
 */
const CODES = accountsFor("S").map((a) => a.code);
const code = fc.constantFrom(...CODES);
const amount = fc.bigInt({ min: 1n, max: 99_999_999_999n });

/** Lines that balance: any one-sided lines, then one that squares them. */
const balanced = fc.array(fc.record({ account: code, amount,
  debit: fc.boolean() }), { minLength: 1, maxLength: 7 })
  .chain((rows) => code.map((closing): DraftLine[] => {
    const net = rows.reduce((n, r) => n + (r.debit ? r.amount : -r.amount),
      0n);
    const lines = rows.map((r) => line(r.account, r.debit ? r.amount : 0n,
      r.debit ? 0n : r.amount));
    return net === 0n ? [...lines, ...lines.map((l) => ({ ...l,
      debit: l.credit, credit: l.debit }))]
      : [...lines, net > 0n ? line(closing, 0n, net)
        : line(closing, -net, 0n)];
  }));

function line(account: string, debit: bigint, credit: bigint): DraftLine {
  return { account, debit: ledgerFils(debit), credit: ledgerFils(credit),
    note: "" };
}

const SRC: Sources = { today: "2026-10-27", mode: "S", run: "2026-10",
  runSigned: false, payLines: null, headcounts: new Map(),
  settlements: [], recon: { loaded: false, signed: false, file: null },
  claims: [], log: [] };

/** A log that books each journal and has a second person sign it. */
function logOf(journals: DraftLine[][], reverse: number[] = []):
  LedgerEvent[] {
  const log: LedgerEvent[] = [];
  let seq = 1;
  const ids: string[] = [];
  for (const lines of journals) {
    const prepared = seq;
    log.push({ kind: "j-prepare", seq: seq++, by: "hr", on: "2026-10-27",
      date: "2026-10-27", memo: "m", reason: "because", lines });
    log.push({ kind: "j-decide", seq: seq++, by: "gm", on: "2026-10-27",
      of: prepared, verdict: "sign", note: "" });
    ids.push(`man:${prepared}`);
  }
  for (const i of reverse) {
    const of = ids[i];
    if (of !== undefined) {
      log.push({ kind: "reverse", seq: seq++, by: "gm", on: "2026-10-27",
        of, reason: "mistake" });
    }
  }
  return log;
}

const runs = { numRuns: 60 };

describe("a journal posts only when debits equal credits", () => {
  it("passes the engine's check exactly when the sides are equal", () => {
    fc.assert(fc.property(fc.array(fc.record({ account: code, amount,
      debit: fc.boolean() }), { minLength: 2, maxLength: 8 }), (rows) => {
      const lines = rows.map((r) => line(r.account,
        r.debit ? r.amount : 0n, r.debit ? 0n : r.amount));
      const dr = lines.reduce((n, l) => n + l.debit, 0n);
      const cr = lines.reduce((n, l) => n + l.credit, 0n);
      expect(whyUnbalanced(lines) === null).toBe(dr === cr);
    }), runs);
  });

  it("refuses a balanced journal once one amount moves by a fil", () => {
    fc.assert(fc.property(balanced, (lines) => {
      expect(whyUnbalanced(lines)).toBeNull();
      const [first, ...rest] = lines;
      const moved = { ...first!, debit: ledgerFils(first!.debit + 1n),
        credit: first!.credit };
      expect(whyUnbalanced([moved, ...rest])).not.toBeNull();
    }), runs);
  });

  it("refuses a line on both sides, on neither, or only one line", () => {
    expect(whyUnbalanced([line("6120", 5n, 5n), line("2020", 0n, 0n)]))
      .toBe("line-sides");
    expect(whyUnbalanced([line("6120", 5n, 0n)])).toBe("too-few-lines");
  });

  it("is enforced by the reducer, not only by the form", () => {
    fc.assert(fc.property(fc.array(fc.record({ account: code, amount,
      debit: fc.boolean() }), { minLength: 2, maxLength: 6 }), (rows) => {
      const lines = rows.map((r) => line(r.account,
        r.debit ? r.amount : 0n, r.debit ? 0n : r.amount));
      const dr = lines.reduce((n, l) => n + l.debit, 0n);
      const cr = lines.reduce((n, l) => n + l.credit, 0n);
      const s = reduceLedger<LedgerSlice>(LEDGER_INITIAL, { type:
        "ledger-log", event: { kind: "j-prepare", by: "hr",
          on: "2026-10-27", date: "2026-10-27", memo: "m",
          reason: "because", lines } as LedgerDraftEvent });
      expect(s.ledgerLog.length === 1).toBe(dr === cr);
    }), runs);
  });
});

describe("the trial balance of everything posted balances", () => {
  it("has equal debit and credit columns for any set of journals", () => {
    fc.assert(fc.property(fc.array(balanced, { minLength: 1,
      maxLength: 6 }), (journals) => {
      const l = buildLedger({ ...SRC, log: logOf(journals) });
      expect(l.journals).toHaveLength(journals.length);
      const tb = trialOf(l.journals, "S", true);
      expect(tb.balanced).toBe(true);
      expect(tb.totals.debit).toBe(tb.totals.credit);
      expect(tb.totals.closing).toBe(0n);
      const dr = journals.flat().reduce((n, y) => n + y.debit, 0n);
      expect(tb.totals.debit).toBe(dr);
    }), runs);
  });

  it("stays balanced and nets to nothing after reversals", () => {
    fc.assert(fc.property(fc.array(balanced, { minLength: 1,
      maxLength: 5 }), fc.array(fc.nat(4), { maxLength: 5 }),
    (journals, rev) => {
      const l = buildLedger({ ...SRC, log: logOf(journals, rev) });
      const tb = trialOf(l.journals, "S", true);
      expect(tb.balanced).toBe(true);
      expect(tb.totals.debit).toBe(tb.totals.credit);
      for (const j of l.journals.filter((x) => x.reversedBy !== null)) {
        const r = l.byId.get(j.reversedBy!)!;
        expect(r.lines.map((y) => [y.account, y.debit, y.credit]))
          .toEqual(swapSides(j.lines).map((y) =>
            [y.account, y.debit, y.credit]));
        for (const y of j.lines) {
          const net = [...j.lines, ...r.lines].filter((z) =>
            z.account === y.account).reduce((n, z) =>
            n + z.debit - z.credit, 0n);
          expect(net).toBe(0n);
        }
      }
      // One reversal per journal, and never a reversal of a reversal.
      const first = new Set(rev.filter((i) => i < journals.length));
      expect(l.journals.filter((j) => j.origin === "reversal"))
        .toHaveLength(first.size);
    }), runs);
  });
});

describe("a month lock only moves the way the engine allows", () => {
  type Step = [string, string];
  const move = fc.constantFrom<Step>(["ask", "soft-closed"],
    ["ask", "closed"], ["ask", "open"], ["sign", ""], ["decline", ""]);

  it("never leaves a closed month, whatever is asked and decided", () => {
    fc.assert(fc.property(fc.array(move, { maxLength: 14 }), (steps) => {
      let s: LedgerSlice = LEDGER_INITIAL;
      const seen: string[] = [];
      for (const [k, to] of steps) {
        const waiting = s.ledgerLog.filter((e) => e.kind === "period-ask"
          && !s.ledgerLog.some((d) => d.kind === "period-decide" &&
            d.of === e.seq)).at(-1);
        const e = k === "ask" ? { kind: "period-ask", period: "2026-10",
          to, reason: "month end", posted: [], by: "hr",
          on: "2026-10-27" } : waiting === undefined ? null
          : { kind: "period-decide", of: waiting.seq, verdict: k,
            note: "no", by: "gm", on: "2026-10-27" };
        if (e !== null) {
          s = reduceLedger(s, { type: "ledger-log",
            event: e as LedgerDraftEvent });
        }
        seen.push(statusesOf(s.ledgerLog as PeriodItem[])("2026-10"));
      }
      const at = seen.indexOf("closed");
      if (at >= 0) expect(seen.slice(at).every((x) => x === "closed"))
        .toBe(true);
      // The months before October stay closed whatever happens.
      expect(statusesOf(s.ledgerLog as PeriodItem[])("2026-09"))
        .toBe("closed");
    }), runs);
  });
});

describe("what the ledger prints is never read as an amount", () => {
  it("leaves account labels, journal numbers and dates alone", () => {
    const text = [...ACCOUNTS.map((a) => `${a.code} ${a.name}`),
      "PR-0001 PF-0001 BM-0001 MJ-0001 RV-0012", "2026-10-27 2026-11-01",
      "man:12 auto:pay-run:2026-10"].join("\n");
    expect(findMoney(text)).toEqual([]);
  });
});
