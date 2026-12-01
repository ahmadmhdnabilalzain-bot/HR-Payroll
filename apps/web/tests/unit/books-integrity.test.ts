import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { IntegrityCode } from "@payroll/engine";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { isRegisterJournal } from "../../src/ledger/register";
import { runApprovalId } from "../../src/demo/derive";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { buildLedger, type Journal } from "../../src/ledger/derive";
import { payLinesOf, sourcesOf } from "../../src/ledger/sources";
import type { LedgerDraftEvent } from "../../src/ledger/state";
import { AREAS } from "../../src/books/integrity/areas";
import { integrityAudit } from "../../src/books/integrity/audit";
import { checkExplain, figureExplain }
  from "../../src/books/integrity/explain";
import { closeDates, countsOf, dueOf, integrityInput, runIntegrity,
  runsOf, scheduleOf } from "../../src/books/integrity/model";
import { whyNotIntegrity } from "../../src/books/integrity/rules";
import { WORDS, say, type WordKey }
  from "../../src/books/integrity/words";
import { contractProblems } from "../../src/components/explain/types";
import type { BooksDraftEvent, BooksEvent } from "../../src/books/types";

const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d0 = src.at({});
const hr = personFor(d0, "hr");
const gm = personFor(d0, "gm");
const step = (by: string, e: Record<string, unknown>): Action =>
  ({ type: "ledger-log", event: { ...e, by, on: "2026-10-27" } as
    LedgerDraftEvent });
const signed = reduce({ ...INITIAL, role: "gm" } as DemoState,
  { type: "decide", id: runApprovalId(d0)!, verdict: "approve" });
const withMore = [step(hr, { kind: "paid", run: "2026-10",
  seal: payLinesOf(x, {}) })].reduce(reduce, signed);
const ledger = buildLedger(sourcesOf(src.at(withMore.ibans), withMore, x,
  pay));

describe("the integrity check on the live ledger", () => {
  it("passes the untouched demo ledger: the demo opening, no finding",
    () => {
      const s = { ...INITIAL, role: "hr" } as DemoState;
      const l = buildLedger(sourcesOf(src.at(s.ibans), s, x, pay));
      const r = runIntegrity(l.journals, s.ledgerLog, "S");
      expect(r.ok).toBe(true);
      // The 19 demo opening journals (G2) and the register's 17 rows,
      // and no payroll journal yet.
      expect(r.checked).toBe(36);
      expect(l.journals.every((j) => j.source === "opening" ||
        isRegisterJournal(j.id))).toBe(true);
      expect(r.checks.every((c) => c.pass)).toBe(true);
    });

  it("passes the demo ledger with the pay run and file posted", () => {
    expect(ledger.journals.length).toBeGreaterThan(0);
    const r = runIntegrity(ledger.journals, withMore.ledgerLog, "S");
    expect(r.findings).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.checked).toBe(ledger.journals.length);
  });

  const tamper = (f: (j: Journal[]) => Journal[]) =>
    runIntegrity(f([...ledger.journals]), withMore.ledgerLog, "S")
      .findings.map((x) => x.code);

  it("catches a tampered amount, a gap and a stray account", () => {
    const [a, ...rest] = ledger.journals;
    const bad = { ...a!, lines: a!.lines.map((l, i) => i === 0 ? { ...l,
      debit: l.debit + 1n } : l) } as Journal;
    expect(tamper(() => [bad, ...rest])).toContain("JOURNAL_UNBALANCED");
    expect(tamper(() => [bad, ...rest])).toContain("TRIAL_OUT");
    expect(tamper((js) => js.map((j, i) => i === 0 ? { ...j,
      number: j.series + "-0009" } : j))).toContain("SERIES_GAP");
    expect(tamper((js) => js.map((j, i) => i === 0 ? { ...j,
      lines: j.lines.map((l) => ({ ...l, account: "9999" })) }
      : j))).toContain("ORPHAN_LINE");
    expect(tamper((js) => js.map((j, i) => i === 0 ? { ...j,
      reverses: "nope" } : j))).toContain("ORPHAN_REVERSAL");
  });

  it("detects a journal entered after its month was closed", () => {
    const log = [
      { kind: "period-ask", seq: 1, by: hr, on: "2026-10-01",
        period: "2026-10", to: "soft-closed", reason: "r", posted: [] },
      { kind: "period-decide", seq: 2, by: gm, on: "2026-10-02", of: 1,
        verdict: "sign", note: "" },
      { kind: "period-ask", seq: 3, by: hr, on: "2026-10-04",
        period: "2026-10", to: "closed", reason: "r", posted: [] },
      { kind: "period-decide", seq: 4, by: gm, on: "2026-10-05", of: 3,
        verdict: "sign", note: "" }] as never[];
    expect(closeDates(log).get("2026-10")).toBe("2026-10-05");
    const r = runIntegrity(ledger.journals, log, "S");
    const codes = r.findings.map((f) => f.code);
    expect(codes).toContain("PERIOD_LOCK_BREACH");
    expect(integrityInput(ledger.journals, log, "S").periods
      .find((p) => p.period === "2026-10")).toMatchObject({
      status: "closed", closedOn: "2026-10-05" });
  });
});

const run = (o: Partial<Extract<BooksEvent, { kind: "integrity-run" }>>
  = {}): BooksEvent => ({ kind: "integrity-run", seq: 1, by: hr,
  on: "2026-11-30", period: "2026-11", checked: 5, findings: 0,
  counts: countsOf(runIntegrity([], [], "S")), ok: true, ...o });
const sched = (frequency: "off" | "daily" | "weekly" | "monthly",
  seq = 1): BooksEvent => ({ kind: "integrity-schedule", seq, by: hr,
  on: "2026-11-01", frequency });

describe("history, schedule and rules", () => {
  it("is off by default and never due", () => {
    expect(scheduleOf([])).toBe("off");
    expect(dueOf([], "2026-11-30").due).toBe(false);
  });
  it("is due at once when set and never run, then after its interval",
    () => {
      expect(dueOf([sched("weekly")], "2026-11-30").due).toBe(true);
      const log = [sched("weekly"), run({ seq: 2 })];
      expect(dueOf(log, "2026-11-30")).toMatchObject({ due: false,
        nextDue: "2026-12-07", last: "2026-11-30" });
      expect(dueOf(log, "2026-12-07").due).toBe(true);
    });
  it("lists runs newest first", () => {
    const log = [run({ seq: 1, on: "2026-11-01" }),
      run({ seq: 2, on: "2026-11-30" })];
    expect(runsOf(log).map((e) => e.seq)).toEqual([2, 1]);
  });
  const draft = (e: Record<string, unknown>) =>
    ({ ...e, by: hr, on: "2026-11-30" }) as unknown as BooksDraftEvent;
  it("refuses a schedule with no change or a bad value", () => {
    expect(whyNotIntegrity([], draft({ kind: "integrity-schedule",
      frequency: "off" }))).toBe("no-change");
    expect(whyNotIntegrity([], draft({ kind: "integrity-schedule",
      frequency: "hourly" }))).toBe("bad-frequency");
    expect(whyNotIntegrity([], draft({ kind: "integrity-schedule",
      frequency: "daily" }))).toBeNull();
  });
  it("refuses a run whose counts or flag disagree", () => {
    const counts = countsOf(runIntegrity([], [], "S"));
    const ok = { kind: "integrity-run", period: "2026-11", checked: 3,
      findings: 0, counts, ok: true };
    expect(whyNotIntegrity([], draft(ok))).toBeNull();
    expect(whyNotIntegrity([], draft({ ...ok, findings: 2 })))
      .toBe("bad-counts");
    const bad = { ...counts, SERIES_GAP: 1 } as Record<IntegrityCode,
      number>;
    expect(whyNotIntegrity([], draft({ ...ok, counts: bad, findings: 1 })))
      .toBe("bad-flag");
    expect(whyNotIntegrity([], draft({ ...ok, period: "Nov" })))
      .toBe("bad-period");
  });
});

describe("audit, areas, explain and words", () => {
  const make = ((action: string, area: "pay", subject: { kind: string;
    id: string; label: string }, summary: string) => ({ action, area,
    actorId: "x", on: "2026-11-30", subject, summary })) as never;
  it("writes an audit line with no amount", () => {
    const a = integrityAudit(draft0({ kind: "integrity-run",
      period: "2026-11", checked: 4, findings: 2, ok: false,
      counts: {} }), make, "HR");
    expect(a?.summary).toBe("HR ran the books integrity check for " +
      "2026-11: 2 findings.");
    expect(integrityAudit(draft0({ kind: "integrity-schedule",
      frequency: "weekly" }), make, "HR")?.action)
      .toBe("pay.books-integrity-schedule");
    expect(integrityAudit(draft0({ kind: "close-step" }), make, "HR"))
      .toBeNull();
  });
  it("lists one area for HR and the GM, IT kept out", () => {
    expect(AREAS.map((a) => a.id)).toEqual(["books.integrity"]);
    expect(AREAS[0]).toMatchObject({ noIt: true, roles: ["hr", "gm"],
      route: { section: "books", rest: ["integrity"] } });
  });
  it("has explanations that meet the contract", () => {
    const r = runIntegrity(ledger.journals, [], "S");
    expect(contractProblems(figureExplain(r, "2026-11", boundSay)))
      .toEqual([]);
    for (const c of r.checks) {
      expect(contractProblems(checkExplain(c, r, "2026-11", boundSay)))
        .toEqual([]);
    }
  });
  const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
    string]][];
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  it("has English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === "" || ar.trim() === ""])
        .toEqual([key, false]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
    }
    expect(readFileSync(join(__dirname, "..", "..", "src", "books",
      "integrity", "words.ts"), "utf8")).toMatch(/NEEDS NATIVE REVIEW/);
  });
  it("makes no claim and avoids the banned words", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/\bapprov|keka|compliant|certified/i);
    expect(say("en", "lede")).toMatch(/does not prove anything/);
    expect(say("en", "lede")).toMatch(/against themselves/);
    expect(say("en", "schedule.demo")).toMatch(/no background worker/);
  });
});

const boundSay = (k: WordKey, v?: Record<string, string | number>) =>
  say("en", k, v);
function draft0(e: Record<string, unknown>): BooksDraftEvent {
  return { ...e, by: "x", on: "2026-11-30" } as unknown as BooksDraftEvent;
}
