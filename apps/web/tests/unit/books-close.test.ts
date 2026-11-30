import { describe, expect, it } from "vitest";
import { CLOSE_STEP_IDS, ledgerFils, type CloseStepId } from "@payroll/engine";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { runApprovalId } from "../../src/demo/derive";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { buildLedger, trialOf } from "../../src/ledger/derive";
import { statusesOf } from "../../src/ledger/periods";
import { modeOf, payLinesOf, sourcesOf, type LedgerApi }
  from "../../src/ledger/sources";
import { whyNotPlace, type LedgerDraftEvent } from "../../src/ledger/state";
import { AREAS } from "../../src/books/close/areas";
import { closeAudit } from "../../src/books/close/audit";
import { evidenceOf, factsOf } from "../../src/books/close/facts";
import { checklistOf, closeTicks, closingLines, integrityState,
  recurringRuns, rollOf } from "../../src/books/close/model";
import { whyNotClose, whyNotCloseSign } from "../../src/books/close/rules";
import { WORDS, say, type WordKey } from "../../src/books/close/words";
import { BOOKS_INITIAL, reduceBooks } from "../../src/books/state";
import type { BooksDraftEvent, BooksEvent } from "../../src/books/types";

const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d0 = src.at({});
const runId = runApprovalId(d0)!;
const hr = personFor(d0, "hr");
const gm = personFor(d0, "gm");
const as = (role: Role): DemoState => ({ ...INITIAL, role });
function run(s: DemoState, ...as: Action[]): DemoState {
  return as.reduce((st, a) => {
    const next = reduce(st, a);
    const e = next === st ? null : auditFor(a, st, src.at(st.ibans));
    return e === null ? next : reduce(next, { type: "audit-append",
      entry: e });
  }, s);
}
const lstep = (by: string, e: Record<string, unknown>): Action =>
  ({ type: "ledger-log", event: { ...e, by, on: "2026-10-27" } as
    LedgerDraftEvent });
const sign: Action = { type: "decide", id: runId, verdict: "approve" };
const paid = lstep(hr, { kind: "paid", run: "2026-10",
  seal: payLinesOf(x, {}) });
const ask = (by: string, to: string, period = "2026-10") =>
  lstep(by, { kind: "period-ask", period, to, reason: "Month done",
    posted: [] });
const decide = (by: string, of: number) =>
  lstep(by, { kind: "period-decide", of, verdict: "sign", note: "" });
const ledgerOf = (s: DemoState) =>
  buildLedger(sourcesOf(src.at(s.ibans), s, x, pay));
const apiOf = (s: DemoState): LedgerApi => ({ ledger: ledgerOf(s),
  d: src.at(s.ibans), s, today: "2026-10-27", mode: modeOf(), me: hr,
  canAct: true, canDecide: false, log: () => undefined,
  posted: () => [] });

const bk = (e: Record<string, unknown>, seq: number, by = hr)
  : BooksEvent => ({ ...e, seq, by, on: "2026-10-27" } as BooksEvent);
const draft = (e: Record<string, unknown>, by = hr): BooksDraftEvent =>
  ({ ...e, by, on: "2026-10-27" } as BooksDraftEvent);
const tickOf = (step: CloseStepId, seq: number, by = hr) =>
  bk({ kind: "close-step", period: "2026-10", step, done: true }, seq, by);
const ALL = CLOSE_STEP_IDS.map((s, i) => tickOf(s, i + 1));

describe("the close's words and areas", () => {
  const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
    string]][];
  const holes = (t: string) => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  it("has English and Arabic for every key, same placeholders", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === "", ar.trim() === ""])
        .toEqual([key, false, false]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
    }
  });
  it("never says 'approved' and makes no claim", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/\bapprov|keka|compliant|certified/i);
    expect(say("ar", "ticked", { name: "A", date: "B" })).toContain("A");
  });
  it("is one area, HR and GM, IT outside", () => {
    expect(AREAS.map((a) => a.id)).toEqual(["books.close"]);
    expect(AREAS[0]).toMatchObject({ noIt: true, roles: ["hr", "gm"],
      route: { section: "books", rest: ["close"] } });
  });
});

describe("whyNotClose: the order and the people", () => {
  it("refuses a step out of order and takes it in order", () => {
    const step = (s: CloseStepId) => draft({ kind: "close-step",
      period: "2026-10", step: s, done: true });
    expect(whyNotClose([], step("pay-file"))).toBe("close.order");
    expect(whyNotClose([], step("pay-run"))).toBeNull();
    expect(whyNotClose([tickOf("pay-run", 1)], step("pay-file")))
      .toBeNull();
    expect(whyNotClose([tickOf("pay-run", 1)], step("pay-run")))
      .toBe("close.already");
  });

  it("will not tick what the books show unmet or in trouble", () => {
    const ctx = { evidence: { ...Object.fromEntries(CLOSE_STEP_IDS.map(
      (s) => [s, "manual"])), "pay-run": "unmet", bills: "problem" } as
      never };
    const step = (s: CloseStepId) => draft({ kind: "close-step",
      period: "2026-10", step: s, done: true });
    expect(whyNotClose([], step("pay-run"), ctx)).toBe("close.evidence");
    expect(whyNotClose([], step("bills"), ctx)).toBe("close.problem");
  });

  it("will not ask to close with a blocked or unfinished list", () => {
    const a = (to: string, blocked = 0) => draft({ kind: "close-ask",
      period: "2026-10", to, reason: "All checked", snapshot: [], blocked });
    expect(whyNotClose(ALL.slice(0, 7), a("closed"))).toBe("close.notready");
    expect(whyNotClose(ALL, a("closed"))).toBeNull();
    expect(whyNotClose(ALL, a("closed", 1))).toBe("close.blocked");
    const ctx = { evidence: { ...Object.fromEntries(CLOSE_STEP_IDS.map(
      (s) => [s, "manual"])), integrity: "problem" } as never };
    expect(whyNotClose(ALL, a("closed"), ctx)).toBe("close.blocked");
    expect(whyNotClose([], a("soft-closed"))).toBe("close.notready");
    expect(whyNotClose(ALL.slice(0, 2), a("soft-closed"))).toBeNull();
  });

  it("needs a reason of three letters to ask, and to reopen", () => {
    const ask1 = draft({ kind: "close-ask", period: "2026-10",
      to: "closed", reason: " a ", snapshot: [], blocked: 0 });
    expect(whyNotClose(ALL, ask1)).toBe("close.need-reason");
    const re = (reason: string) => draft({ kind: "close-reopen",
      period: "2026-10", reason });
    expect(whyNotClose([], re(""))).toBe("close.need-reason");
    expect(whyNotClose([], re("ab"))).toBe("close.need-reason");
    expect(whyNotClose([], re("A late bill"))).toBeNull();
  });
});

describe("the close with the ledger's own period mechanism", () => {
  const reopen = draft({ kind: "close-reopen", period: "2026-10",
    reason: "A late bill" });

  it("soft closes first: closed straight from open is refused", () => {
    const s = as("hr");
    const a = (to: string) => draft({ kind: "close-ask", period: "2026-10",
      to, reason: "All checked", snapshot: [], blocked: 0 });
    const ctx = { ledgerLog: s.ledgerLog };
    expect(whyNotClose(ALL, a("closed"), ctx))
      .toBe("close.ledger.bad-move");
    expect(whyNotClose(ALL, a("soft-closed"), ctx)).toBeNull();
  });

  it("never lets the person who asked sign: a second person does", () => {
    const s = run(as("hr"), ask(hr, "soft-closed"));
    const seq = s.ledgerLog[0]!.seq;
    expect(whyNotCloseSign(s.ledgerLog, hr, seq, "sign", ""))
      .toBe("close.same-person");
    expect(whyNotCloseSign(s.ledgerLog, gm, seq, "sign", "")).toBeNull();
    expect(whyNotCloseSign(s.ledgerLog, gm, 99, "sign", ""))
      .toBe("close.no-request");
    expect(whyNotCloseSign(s.ledgerLog, gm, seq, "decline", ""))
      .toBe("close.need-decline-reason");
  });

  it("a soft-closed month can be reopened with a reason", () => {
    const s = run(as("hr"), ask(hr, "soft-closed"));
    const s2 = run(s, decide(gm, s.ledgerLog[0]!.seq));
    expect(statusesOf(s2.ledgerLog)("2026-10")).toBe("soft-closed");
    expect(whyNotClose([], reopen, { ledgerLog: s2.ledgerLog }))
      .toBeNull();
    expect(whyNotClose([], reopen, { ledgerLog: as("hr").ledgerLog }))
      .toBe("close.ledger.bad-move");
    // The ledger's own ask (to open) is allowed, and waits for a second.
    const s3 = run(s2, ask(hr, "open"));
    expect(s3.ledgerLog.length).toBe(3);
    const s4 = run(s3, decide(gm, s3.ledgerLog[2]!.seq));
    expect(statusesOf(s4.ledgerLog)("2026-10")).toBe("open");
  });

  it("a closed month refuses a journal dated inside it, and a reopen", () => {
    let s = run(as("hr"), ask(hr, "soft-closed"));
    s = run(s, decide(gm, s.ledgerLog[0]!.seq));
    s = run(s, ask(hr, "closed"));
    s = run(s, decide(gm, s.ledgerLog[2]!.seq));
    expect(statusesOf(s.ledgerLog)("2026-10")).toBe("closed");
    expect(whyNotPlace(s.ledgerLog, "2026-10-15")).toBe("closed-month");
    expect(whyNotPlace(s.ledgerLog, "2026-11-02")).toBeNull();
    expect(whyNotClose([], reopen, { ledgerLog: s.ledgerLog }))
      .toBe("close.ledger.closed-final");
    expect(whyNotClose([], draft({ kind: "close-step", period: "2026-10",
      step: "pay-run", done: true }), { ledgerLog: s.ledgerLog }))
      .toBe("close.closed");
  });
});

describe("what the books say about each step", () => {
  it("shows an untouched month as waiting, with nothing posted", () => {
    const s = as("hr");
    const f = factsOf(apiOf(s), [], "2026-10");
    expect(f["pay-run"].evidence).toBe("unmet");
    expect(f["pay-file"].evidence).toBe("unmet");
    expect(f.statement.evidence).toBe("unmet");
    expect(f.journals.evidence).toBe("met");
    expect(f.bills.evidence).toBe("manual");
    expect(f.integrity.evidence).toBe("unmet");
    const c = checklistOf([], "2026-10", evidenceOf(f));
    expect(c.ready).toBe(false);
    expect(c.steps.every((r) => r.status === "waiting")).toBe(true);
  });

  it("follows the pay run and the cleared file", () => {
    const a = factsOf(apiOf(run(as("hr"), sign)), [], "2026-10");
    expect(a["pay-run"].evidence).toBe("met");
    expect(a["pay-file"].evidence).toBe("unmet");
    const b = factsOf(apiOf(run(as("hr"), sign, paid)), [], "2026-10");
    expect(b["pay-file"].evidence).toBe("met");
    expect(b["pay-run"].money[0]?.fils).toBeGreaterThan(0n);
  });

  it("waits on a manual journal until a second person signs it", () => {
    const j = lstep(hr, { kind: "j-prepare", date: "2026-10-20",
      memo: "Accrual", reason: "Late bill", lines: [
        { account: "5010", debit: ledgerFils(100n), credit: ledgerFils(0n),
          note: "" },
        { account: "2110", debit: ledgerFils(0n), credit: ledgerFils(100n),
          note: "" }] });
    const s = run(as("hr"), j);
    expect(factsOf(apiOf(s), [], "2026-10").journals.evidence)
      .toBe("unmet");
  });

  it("reads recurring and integrity events of the books log", () => {
    const log = [bk({ kind: "recurring-run", period: "2026-10",
      templateId: "t1", key: "k" }, 1),
    bk({ kind: "integrity-run", period: "2026-10", ok: false }, 2)];
    expect(recurringRuns(log, "2026-10")).toBe(1);
    expect(recurringRuns(log, "2026-11")).toBe(0);
    expect(integrityState(log, "2026-10")).toBe("fail");
    expect(integrityState([...log, bk({ kind: "integrity-run",
      period: "2026-10", ok: true }, 3)], "2026-10")).toBe("pass");
    const f = factsOf(apiOf(as("hr")), log, "2026-10");
    expect(f.recurring.evidence).toBe("met");
    expect(f.integrity.evidence).toBe("problem");
  });
});

describe("ticks, the roll and postings", () => {
  it("folds ticks: the last word wins, a repeat is one tick", () => {
    const log = [tickOf("pay-run", 1), tickOf("pay-run", 2, gm),
      bk({ kind: "close-step", period: "2026-10", step: "pay-run",
        done: false }, 3), tickOf("pay-run", 4, gm)];
    expect(closeTicks(log, "2026-10")).toEqual({ "pay-run": { by: gm,
      on: "2026-10-27" } });
    expect(closeTicks(log, "2026-11")).toEqual({});
  });

  it("rolls the closing trial balance into an opening that balances", () => {
    const s = run(as("hr"), sign, paid);
    const l = ledgerOf(s);
    const lines = closingLines(l.journals, "2026-10", (js) =>
      trialOf(js, modeOf(), true));
    expect(lines.length).toBeGreaterThan(0);
    const r = rollOf("2026-10", lines);
    expect(r.closingBalanced).toBe(true);
    expect(r.openingBalanced).toBe(true);
    expect(r.to).toBe("2026-11");
    // Income and expense reset: only balance-sheet accounts carry.
    expect(r.opening.every((o) => ["asset", "liability", "equity"]
      .includes(o.type))).toBe(true);
    expect(r.resultCarry).toBe(-lines.filter((y) => y.type === "income" ||
      y.type === "expense").reduce((n, y) => n + y.closing, 0n));
  });

  it("posts nothing: asking, ticking and reopening add no journal", () => {
    const s = run(as("hr"), sign, paid);
    const before = ledgerOf(s).journals.length;
    const log = ALL.reduce((st, e) => reduceBooks(st,
      { type: "books-log", event: e }), BOOKS_INITIAL);
    expect(log.booksLog.length).toBe(8);
    expect(ledgerOf({ ...s, ...log }).journals.length).toBe(before);
    expect(s.ledgerLog.every((e) => e.kind !== "j-prepare")).toBe(true);
  });

  it("writes an audit line for each step, with no amount", () => {
    const make = ((action: string, area: "pay", subject: unknown,
      summary: string) => ({ action, area, subject, summary })) as never;
    const events = [draft({ kind: "close-step", period: "2026-10",
      step: "pay-run", done: true }), draft({ kind: "close-ask",
      period: "2026-10", to: "closed", reason: "x y z", snapshot: [],
      blocked: 0 }), draft({ kind: "close-reopen", period: "2026-10",
      reason: "late" }), draft({ kind: "close-note", period: "2026-10",
      text: "n" })];
    for (const e of events) {
      const a = closeAudit(e, make, "Someone") as unknown as
        { summary: string };
      expect(a.summary).toMatch(/Someone/);
      expect(a.summary).not.toMatch(/\d{1,3}(,\d{3})+\.\d\d|AED/);
    }
  });
});
