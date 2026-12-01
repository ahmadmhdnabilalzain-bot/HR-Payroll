import {
  ledgerFils,
  recurKey,
  recurReverseKey,
  type RecurTemplate,
} from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { buildLedger, trialOf } from "../../src/ledger/derive";
import { onlyOpening, withoutOpening } from "./ledger-only";
import { sourcesOf } from "../../src/ledger/sources";
import {
  LEDGER_INITIAL,
  reduceLedger,
  waitingJournals,
  type LedgerDraftEvent,
  type LedgerSlice,
} from "../../src/ledger/state";
import { recurringAudit } from "../../src/books/recurring/audit";
import { planReversal, planRuns } from "../../src/books/recurring/run";
import { recurDue, recurStateOf, recurStates, whyNotRecurring }
  from "../../src/books/recurring/rules";
import type { BooksDraftEvent, BooksEvent } from "../../src/books/types";

const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d0 = src.at({});
const hr = personFor(d0, "hr");
const gm = personFor(d0, "gm");
const f = ledgerFils;
const T: RecurTemplate = { id: "rt-1", name: "Training fund",
  memo: "Training fund", reason: "Fixed monthly set-aside",
  frequency: "monthly", start: "2026-10", end: null, dayRule: "last",
  lines: [{ account: "6120", debit: f(5000n), credit: f(0n), note: "" },
    { account: "2020", debit: f(0n), credit: f(5000n), note: "" }] };

/** The books log: events as the reducer would number them. */
function books(...evs: (BooksDraftEvent extends infer E
  ? E extends BooksDraftEvent ? Omit<E, "seq" | "by" | "on"> : never
  : never)[]): BooksEvent[] {
  return evs.map((e, i) => ({ ...e, seq: i + 1, by: hr,
    on: "2026-10-31" }) as BooksEvent);
}
const save = { kind: "recurring-save", template: T } as const;
const asLedger = (steps: LedgerDraftEvent[]): LedgerSlice =>
  steps.reduce<LedgerSlice>((s, e) => reduceLedger(s,
    { type: "ledger-log", event: e }), LEDGER_INITIAL);
const prep = (by: string, date: string, draft = T): LedgerDraftEvent =>
  ({ kind: "j-prepare", by, on: date, date, memo: "Training fund (x)",
    reason: "Recurring", lines: draft.lines.map((l) => ({ ...l })) });
const fullOf = (log: LedgerSlice["ledgerLog"]) => buildLedger(sourcesOf(
  src.at({}), { ...INITIAL, ledgerLog: log } as DemoState, x, pay));
/** The manual journals: the demo opening (G2) left out (ledger-only). */
const ledgerOf = (log: LedgerSlice["ledgerLog"]) =>
  withoutOpening(fullOf(log));

describe("what Run due journals plans", () => {
  const log = books(save);
  it("makes the journal of a period once its date has come", () => {
    expect(planRuns(log, [], hr, "2026-10-30").make).toEqual([]);
    const p = planRuns(log, [], hr, "2026-10-31");
    expect(p.make.map((r) => r.key)).toEqual(["rt-1:2026-10"]);
    expect(p.make[0]!.draft.date).toBe("2026-10-31");
    expect(p.refused).toEqual([]);
  });

  it("runs each period exactly once", () => {
    const ran = books(save, { kind: "recurring-run", templateId: "rt-1",
      period: "2026-10", key: recurKey("rt-1", "2026-10"), ledgerSeq: 1 });
    expect(planRuns(ran, [], hr, "2026-10-31").make).toEqual([]);
    const dup = whyNotRecurring(ran, { kind: "recurring-run",
      templateId: "rt-1", period: "2026-10", key: "rt-1:2026-10",
      ledgerSeq: 1, by: hr, on: "2026-10-31" });
    expect(dup).toBe("rec-already-run");
    expect(planRuns(ran, [], hr, "2026-12-31").make
      .map((r) => r.period)).toEqual(["2026-11", "2026-12"]);
  });

  it("refuses a date in a closed or soft-closed month, creating nothing",
    () => {
      const old = { ...T, start: "2026-07" };
      const p = planRuns(books({ kind: "recurring-save", template: old }),
        [], hr, "2026-10-31");
      expect(p.make.map((r) => r.period)).toEqual(["2026-10"]);
      expect(p.refused.map((r) => [r.period, r.from])).toEqual([
        ["2026-07", { ledger: "closed-month" }],
        ["2026-08", { ledger: "closed-month" }],
        ["2026-09", { ledger: "closed-month" }]]);
      const soft = asLedger([{ kind: "period-ask", by: hr, on: "2026-10-27",
        period: "2026-10", to: "soft-closed", reason: "Month end",
        posted: [] }, { kind: "period-decide", by: gm, on: "2026-10-27",
        of: 1, verdict: "sign", note: "" }]);
      const q = planRuns(log, soft.ledgerLog, hr, "2026-10-31");
      expect(q.make).toEqual([]);
      expect(q.refused[0]!.from).toEqual({ ledger: "soft-closed-month" });
    });

  it("makes a journal that balances", () => {
    const d = planRuns(log, [], hr, "2026-11-30").make;
    for (const r of d) {
      const dr = r.draft.lines.reduce((n, l) => n + l.debit, 0n);
      const cr = r.draft.lines.reduce((n, l) => n + l.credit, 0n);
      expect(dr).toBe(cr);
      expect(r.draft.reason.length).toBeGreaterThan(3);
    }
  });
});

describe("pause, resume and end", () => {
  it("a paused template makes no journal until it is resumed", () => {
    const paused = books(save, { kind: "recurring-pause",
      templateId: "rt-1" });
    const x = recurStateOf(paused, "rt-1")!;
    expect(x.status).toBe("paused");
    expect(recurDue(x, "2026-12-31")).toEqual([]);
    expect(planRuns(paused, [], hr, "2026-12-31").make).toEqual([]);
    const back = books(save, { kind: "recurring-pause",
      templateId: "rt-1" }, { kind: "recurring-resume",
      templateId: "rt-1" });
    expect(planRuns(back, [], hr, "2026-10-31").make).toHaveLength(1);
  });

  it("an ended template stays ended and cannot be saved over", () => {
    const ended = books(save, { kind: "recurring-end",
      templateId: "rt-1" });
    expect(planRuns(ended, [], hr, "2026-12-31").make).toEqual([]);
    const again = (k: "recurring-pause" | "recurring-resume" |
      "recurring-end") => whyNotRecurring(ended, { kind: k,
      templateId: "rt-1", by: hr, on: "2026-11-01" });
    expect(again("recurring-pause")).toBe("rec-not-active");
    expect(again("recurring-end")).toBe("rec-ended");
    expect(whyNotRecurring(ended, { kind: "recurring-save", template: T,
      by: hr, on: "2026-11-01" })).toBe("rec-ended");
  });

  it("refuses a template with bad lines or an unknown account", () => {
    const why = (t: RecurTemplate) => whyNotRecurring([], {
      kind: "recurring-save", template: t, by: hr, on: "2026-10-01" });
    expect(why(T)).toBeNull();
    expect(why({ ...T, lines: [T.lines[0]!] })).toBe("rec-unbalanced");
    expect(why({ ...T, lines: [{ ...T.lines[0]!, account: "9999" },
      T.lines[1]!] })).toBe("rec-no-account");
  });
});

describe("a recurring journal in the ledger", () => {
  it("waits for a second person and the trial balance still balances",
    () => {
      const p = planRuns(books(save), [], hr, "2026-10-31").make[0]!;
      const step: LedgerDraftEvent = { kind: "j-prepare", by: hr,
        on: "2026-10-31", ...p.draft };
      const s1 = asLedger([step]);
      expect(s1.ledgerLog).toHaveLength(1);
      expect(waitingJournals(s1.ledgerLog)).toHaveLength(1);
      expect(ledgerOf(s1.ledgerLog).journals).toEqual([]);
      expect(onlyOpening(fullOf(s1.ledgerLog))).toBe(true);
      const same = reduceLedger(s1, { type: "ledger-log", event: {
        kind: "j-decide", by: hr, on: "2026-10-31", of: 1, verdict: "sign",
        note: "" } });
      expect(same.ledgerLog).toHaveLength(1);
      const s2 = reduceLedger(s1, { type: "ledger-log", event: {
        kind: "j-decide", by: gm, on: "2026-10-31", of: 1, verdict: "sign",
        note: "" } });
      const l = ledgerOf(s2.ledgerLog);
      expect(l.journals.map((j) => j.number)).toEqual(["MJ-0001"]);
      expect(l.journals[0]!.postingDate).toBe("2026-10-31");
      const tb = trialOf(l.journals, "S", true);
      expect(tb.balanced).toBe(true);
      expect(tb.totals.debit).toBe(tb.totals.credit);
      expect(tb.totals.debit).toBe(5000n);
      // With the demo opening the whole trial balance still balances.
      expect(trialOf(fullOf(s2.ledgerLog).journals, "S", true).balanced)
        .toBe(true);
    });

  it("after the run, the same period is not made again", () => {
    const first = planRuns(books(save), [], hr, "2026-10-31").make[0]!;
    const log = books(save, { kind: "recurring-run", templateId: "rt-1",
      period: first.period, key: first.key, ledgerSeq: 1 });
    expect(planRuns(log, [], hr, "2026-10-31").make).toEqual([]);
  });
});

describe("the audit line", () => {
  it("says who did what and never an amount", () => {
    const make = (action: string, area: "pay", subject: { kind: string;
      id: string; label: string }, summary: string) =>
      ({ action, area, actorId: hr, on: "2026-10-31", subject, summary });
    const evs = [save, { kind: "recurring-pause", templateId: "rt-1" },
      { kind: "recurring-resume", templateId: "rt-1" },
      { kind: "recurring-end", templateId: "rt-1" },
      { kind: "recurring-run", templateId: "rt-1", period: "2026-10",
        key: "rt-1:2026-10", ledgerSeq: 1 }] as const;
    for (const e of evs) {
      const a = recurringAudit(e, make as never, "HR");
      expect(a).not.toBeNull();
      expect(a!.summary).not.toMatch(/\d{1,3}(,\d{3})+|AED|\b5000\b/);
      expect(a!.action).toMatch(/^pay\.books-recurring-/);
    }
  });
});

/** A ledger in which the run's journal (number 1) has the given fate. */
const runLedger = (verdict: "sign" | "decline" | null) => asLedger([
  prep(hr, "2026-10-31"),
  ...(verdict === null ? [] : [{ kind: "j-decide" as const, by: gm,
    on: "2026-10-31", of: 1, verdict, note: "Checked against the file" }])]);
const ranOct = books(save, { kind: "recurring-run", templateId: "rt-1",
  period: "2026-10", key: recurKey("rt-1", "2026-10"), ledgerSeq: 1 });

describe("reversing a run", () => {
  it("makes one reversing journal, dated today, with the lines swapped",
    () => {
      const p = planReversal(ranOct, runLedger("sign").ledgerLog, hr,
        "2026-11-03", "rt-1", "2026-10");
      expect("make" in p).toBe(true);
      if (!("make" in p)) return;
      expect(p.make.key).toBe("rt-1:2026-10:reverse");
      expect(p.make.draft.date).toBe("2026-11-03");
      expect(p.make.draft.lines.map((l) => [l.account, l.debit, l.credit]))
        .toEqual([["6120", 0n, 5000n], ["2020", 5000n, 0n]]);
    });

  it("waits while the run's own journal waits for sign-off", () => {
    expect(planReversal(ranOct, runLedger(null).ledgerLog, hr,
      "2026-11-03", "rt-1", "2026-10")).toEqual({
      refused: { books: "rec-run-waiting" } });
  });

  it("is refused once the run's journal was declined", () => {
    expect(planReversal(ranOct, runLedger("decline").ledgerLog, hr,
      "2026-11-03", "rt-1", "2026-10")).toEqual({
      refused: { books: "rec-run-declined" } });
  });

  it("reverses a run once: the second try is refused and creates nothing",
    () => {
      const once = books(save, { kind: "recurring-run", templateId: "rt-1",
        period: "2026-10", key: recurKey("rt-1", "2026-10"), ledgerSeq: 1 },
      { kind: "recurring-reverse", templateId: "rt-1", period: "2026-10",
        key: recurReverseKey("rt-1", "2026-10") });
      expect(recurStateOf(once, "rt-1")!.reversed.has("2026-10")).toBe(true);
      expect(planReversal(once, runLedger("sign").ledgerLog, hr,
        "2026-11-03", "rt-1", "2026-10")).toEqual({
        refused: { books: "rec-already-reversed" } });
    });

  it("refuses to reverse a period that was never run", () => {
    expect(planReversal(books(save), [], hr, "2026-11-03", "rt-1",
      "2026-10")).toEqual({ refused: { books: "rec-not-run" } });
  });

  it("refuses a reversal dated in a soft-closed month, creating nothing",
    () => {
      const soft = asLedger([prep(hr, "2026-10-31"),
        { kind: "j-decide", by: gm, on: "2026-10-31", of: 1,
          verdict: "sign", note: "" },
        { kind: "period-ask", by: hr, on: "2026-11-02",
        period: "2026-11", to: "soft-closed", reason: "Month end",
        posted: [] }, { kind: "period-decide", by: gm, on: "2026-11-02",
        of: 3, verdict: "sign", note: "" }]);
      expect(planReversal(ranOct, soft.ledgerLog, hr, "2026-11-03", "rt-1",
        "2026-10")).toEqual({ refused: { ledger: "soft-closed-month" } });
    });

  it("the reversal's own event is audited without an amount", () => {
    const e = { kind: "recurring-reverse", templateId: "rt-1",
      period: "2026-10", key: "rt-1:2026-10:reverse" } as const;
    const make = (action: string, area: "pay", subject: { kind: string;
      id: string; label: string }, summary: string) =>
      ({ action, area, actorId: hr, on: "2026-10-31", subject, summary });
    const a = recurringAudit(e, make as never, "HR");
    expect(a).not.toBeNull();
    expect(JSON.stringify(a)).not.toMatch(/5000|50\.00/);
  });
});
