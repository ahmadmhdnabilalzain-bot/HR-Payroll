import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { runApprovalId } from "../../src/demo/derive";
import { decisionLocked, INITIAL, reduce, type Action, type DemoState,
  type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { ledgerFils } from "@payroll/engine";
import { buildLedger, closeBlocker, trialOf, type Ledger }
  from "../../src/ledger/derive";
import { matrixOf } from "../../src/ledger/matrix";
import { payLinesOf, sourcesOf } from "../../src/ledger/sources";
import { ledgerNotes, ledgerTasks } from "../../src/ledger/notes";
import { waitingJournals, type LedgerDraftEvent } from "../../src/ledger/state";
import { withoutOpening } from "./ledger-only";

/** The given steps as a list. The arguments are checked one by one, so
 * the checker never builds the Action union for an array literal. */
const list = (...xs: Action[]): Action[] => xs;

const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d0 = src.at({});
const runId = runApprovalId(d0)!;
const hr = personFor(d0, "hr");
const gm = personFor(d0, "gm");
const as = (role: Role): DemoState => ({ ...INITIAL, role });

/** What the provider does: the action, then its audit line. */
function run(s: DemoState, ...as: Action[]): DemoState {
  return as.reduce((st, a) => {
    const next = reduce(st, a);
    const e = next === st ? null : auditFor(a, st, src.at(st.ibans));
    return e === null ? next : reduce(next, { type: "audit-append",
      entry: e });
  }, s);
}
/** The payroll journals of a ledger: the demo opening (G2) left out
 * (ledger-only.ts); the first test holds that the opening is there. */
const payOnly = withoutOpening;
const fullOf = (s: DemoState): Ledger =>
  buildLedger(sourcesOf(src.at(s.ibans), s, x, pay));
const ledgerOf = (s: DemoState): Ledger => payOnly(fullOf(s));
const step = (by: string, e: Record<string, unknown>): Action =>
  ({ type: "ledger-log", event: { ...e, by, on: "2026-10-27" } as
    LedgerDraftEvent });
const sign: Action = { type: "decide", id: runId, verdict: "approve" };
const paid = step(hr, { kind: "paid", run: "2026-10",
  seal: payLinesOf(x, {}) });
const who = { by: hr, role: "hr" as const, on: "2026-10-27" };
const load: Action = { type: "recon-load", period: "2026-10",
  loaded: { ...who, file: "ZDB-PAYROLL-2026-10.csv" } };
const bal = (l: Ledger, code: string): bigint => l.journals.reduce((n, j) =>
  n + j.lines.filter((y) => y.account === code)
    .reduce((m, y) => m + y.debit - y.credit, 0n), 0n);
const draft = (lines: [string, bigint, bigint][], date = "2026-10-27") =>
  step(hr, { kind: "j-prepare", date, memo: "Accrual", reason: "Late bill",
    lines: lines.map(([account, debit, credit]) => ({ account,
      debit: ledgerFils(debit), credit: ledgerFils(credit), note: "" })) });

describe("the untouched story does not move", () => {
  it("keeps the headline figures, HR's waiting count and no journal", () => {
    const s = as("hr");
    const h = d0.headline();
    expect(waitingCount(d0, s)).toBe(4);
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(String(h.heldNetFils)).toBe("2530000");
    // Only the demo opening journals: no payroll journal before sign-off.
    const full = fullOf(s);
    expect(full.journals.length).toBe(19);
    expect(full.journals.every((j) => j.source === "opening")).toBe(true);
    const l = ledgerOf(s);
    expect(l.journals).toEqual([]);
    expect(full.exceptions).toEqual([]);
    expect(s.ledgerLog).toEqual([]);
  });

  it("adds no To-do row or bell note before anyone acts", () => {
    for (const role of ["hr", "gm", "it", "manager", "employee"] as Role[]) {
      const s = as(role);
      expect(ledgerTasks(d0, s)).toEqual([]);
      expect(ledgerNotes(d0, s)).toEqual([]);
      expect(inboxTasks(d0, s).filter((t) => t.id.startsWith("ledger:")))
        .toEqual([]);
    }
  });
});

describe("the pay run signed off posts the payroll journal", () => {
  const s = run(as("gm"), sign);
  const l = ledgerOf(s);
  const j = l.journals[0]!;

  it("posts one balanced journal of the report's own numbers", () => {
    expect(l.journals).toHaveLength(1);
    expect(j.number).toBe("PR-0001");
    expect(j.source).toBe("pay-run");
    expect(String(j.total)).toBe("93868094");
    const report = x.journal(s.ibans);
    expect(j.total).toBe(report.debits);
    expect(j.lines.reduce((n, y) => n + y.debit, 0n))
      .toBe(j.lines.reduce((n, y) => n + y.credit, 0n));
  });

  it("credits the file, the held net and the loan as the report does",
    () => {
      expect(String(-bal(l, "2110"))).toBe("90843094");
      expect(String(-bal(l, "2115"))).toBe("2530000");
      expect(String(-bal(l, "1110"))).toBe("495000");
      expect(bal(l, "5110")).toBe(0n);
      expect(bal(l, "2140")).toBe(0n);
    });

  it("rolls small departments up, so it has fewer lines than the report",
    () => {
      expect(j.rolledUp).toBe(true);
      expect(j.lines.length).toBeLessThan(x.journal(s.ibans).lines.length);
    });

  it("leaves the headline figures where they were", () => {
    const h = src.at(s.ibans).headline();
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.sifTotalFils)).toBe("90843094");
  });

  it("makes the trial balance balance", () => {
    const tb = trialOf(l.journals, "S", true);
    expect(tb.balanced).toBe(true);
    expect(tb.totals.debit).toBe(tb.totals.credit);
    expect(String(tb.totals.debit)).toBe("93868094");
  });

  it("goes when the sign-off is taken back before the file is issued",
    () => {
      const back = run(s, sign, { type: "undecide", id: runId });
      expect(ledgerOf(back).journals).toEqual([]);
    });

  it("stays once the file is issued: no Undo, no flip, journals kept",
    () => {
      const signed = run(s, sign);
      const issuedFile = { ...signed, runFlow: { ...signed.runFlow,
        file: { by: hr, on: "2026-10-27", run: runId, name: "f.sif",
          people: 1, total: 1 } } };
      const before = ledgerOf(issuedFile).journals;
      expect(before.length).toBeGreaterThan(0);
      expect(decisionLocked(issuedFile, runId)).toBe(true);
      for (const a of [{ type: "undecide", id: runId },
        { type: "decide", id: runId, verdict: "decline" }] as Action[]) {
        const after = run(issuedFile, a);
        expect(after.decided[runId]).toBe("approve");
        expect(ledgerOf(after).journals).toEqual(before);
      }
    });

  it("stays once the books mark the issued file paid", () => {
    const signed = run(s, sign);
    const issuedFile = { ...signed, runFlow: { ...signed.runFlow,
      file: { by: hr, on: "2026-10-27", run: runId, name: "f.sif",
        people: 1, total: 1 } } };
    const back = run(issuedFile, paid, { type: "undecide", id: runId });
    expect(back.decided[runId]).toBe("approve");
    expect(ledgerOf(back).journals.length).toBeGreaterThan(0);
  });

  it("freezes no other decision when a paid entry stands", () => {
    const other = run(s, paid, { type: "decide", id: "other",
      verdict: "approve" }, { type: "undecide", id: "other" });
    expect(other.decided.other).toBeUndefined();
  });

  it("locks only the run's own decision once the file is issued", () => {
    const signed = run(s, sign, { type: "decide", id: "other",
      verdict: "approve" });
    const issuedFile = { ...signed, runFlow: { ...signed.runFlow,
      file: { by: hr, on: "2026-10-27", run: runId, name: "f.sif",
        people: 1, total: 1 } } };
    expect(decisionLocked(issuedFile, "other")).toBe(false);
    expect(run(issuedFile, { type: "undecide", id: "other" })
      .decided.other).toBeUndefined();
  });

  it("tells HR on To-do to mark the file as paid, with no amount", () => {
    // Only once the file's result is recorded (the pay run's own steps
    // come first: payrun/flow, LEDGER 24bf).
    expect(ledgerTasks(d0, { ...s, role: "hr" })).toEqual([]);
    const done = { ...s, role: "hr" as const, runFlow: { ...s.runFlow,
      result: { by: hr, on: "2026-10-27", lines: [], source: "typed" as
        const } } };
    const t = ledgerTasks(d0, done);
    expect(t.map((r) => r.id)).toEqual(["ledger:paid"]);
    expect(JSON.stringify(t)).not.toMatch(/\d{4}/);
    expect(ledgerTasks(d0, { ...s, role: "gm" })).toEqual([]);
  });
});

describe("the salary file marked as paid, and the statement", () => {
  const s1 = run(as("hr"), sign, paid);
  const l1 = ledgerOf(s1);

  it("posts the clearing journal: salaries payable to released", () => {
    const f = l1.byId.get("auto:file:2026-10")!;
    expect(f.number).toBe("PF-0001");
    expect(String(f.total)).toBe("90843094");
    expect(String(bal(l1, "2110"))).toBe("0");
    expect(String(-bal(l1, "1090"))).toBe("90843094");
    expect(l1.standing.find((r) => r.event === "stmt-match")?.waiting)
      .toBe("no-statement");
  });

  it("cannot be marked twice, and needs the run signed off first", () => {
    expect(run(s1, paid).ledgerLog).toHaveLength(1);
    const early = run(as("hr"), paid);
    expect(ledgerOf(early).byId.get("auto:file:2026-10")).toBeUndefined();
  });

  it("posts the statement match once the statement is loaded", () => {
    const s2 = run(s1, load);
    const l2 = ledgerOf(s2);
    const m = l2.byId.get("auto:stmt:2026-10")!;
    expect(m.number).toBe("BM-0001");
    expect(m.lines.map((y) => y.account)).toEqual(["1090", "1095"]);
    expect(String(bal(l2, "1090"))).toBe("0");
    expect(String(-bal(l2, "1095"))).toBe("90843094");
    const tb = trialOf(l2.journals, "S", true);
    expect(tb.balanced).toBe(true);
  });

  it("holds the statement match back when the file changed after sign-off",
    () => {
      const id = src.at({}).heldIds()[0]!;
      const s2 = run(s1, load, { type: "iban", employeeId: id,
        value: src.bankLetterIban(id) });
      const l2 = ledgerOf(s2);
      // The posted journal keeps the file as it was marked as paid.
      expect(String(l2.byId.get("auto:file:2026-10")!.total))
        .toBe("90843094");
      expect(l2.byId.has("auto:stmt:2026-10")).toBe(false);
      expect(l2.standing.find((r) => r.event === "stmt-match")?.waiting)
        .toBe("file-differs");
    });

  it("posts what the posting matrix and the engine's rules say", () => {
    const l2 = ledgerOf(run(s1, load));
    for (const [id, event, mode] of [["auto:file:2026-10", "salary-file",
      "S"], ["auto:stmt:2026-10", "stmt-match", "S"]] as const) {
      const row = matrixOf(mode).find((r) => r.event === event)!;
      const j = l2.byId.get(id)!;
      expect(j.lines.map((y) => [y.account, y.debit > 0n ? "debit"
        : "credit"])).toEqual(row.lines.map((y) => [y.account, y.side]));
      expect(j.number.startsWith(row.series)).toBe(true);
      expect(j.ruleId).toBe(row.ruleId);
    }
    expect(matrixOf("B").find((r) => r.event === "stmt-match")!
      .lines[1]!.account).toBe("1010");
    expect(matrixOf("S").find((r) => r.event === "stmt-match")!
      .lines[1]!.account).toBe("1095");
  });

  it("uses account 1010 where the tenant keeps books itself", () => {
    const l = payOnly(buildLedger({ ...sourcesOf(d0, s1, x, pay),
      mode: "B" }));
    // The match needs the statement; with it the cash side is 1010.
    const l2 = buildLedger({ ...sourcesOf(d0, run(s1, load), x, pay),
      mode: "B" });
    expect(l.journals.length).toBe(2);
    expect(l2.byId.get("auto:stmt:2026-10")?.lines[1]?.account)
      .toBe("1010");
  });
});

describe("with every bank detail fixed first", () => {
  const blocked = [...d0.heldIds(), ...d0.badIbanIds()];
  const fixed = blocked.reduce((st, id) => run(st, { type: "iban",
    employeeId: id, value: src.bankLetterIban(id) }), as("hr"));
  const pay2 = (): Action => step(hr, { kind: "paid", run: "2026-10",
    seal: payLinesOf(x, fixed.ibans) });

  it("posts the whole net to the file and nothing to held pay", () => {
    const l = ledgerOf(run(fixed, sign));
    expect(String(-bal(l, "2110"))).toBe("93373094");
    expect(bal(l, "2115")).toBe(0n);
    expect(String(l.journals[0]!.total)).toBe("93868094");
  });

  it("clears the file and matches the statement to the fils", () => {
    const s = run(fixed, sign, pay2(), load);
    const l = ledgerOf(s);
    expect(l.journals.map((j) => j.number))
      .toEqual(["PR-0001", "PF-0001", "BM-0001"]);
    expect(String(bal(l, "1090"))).toBe("0");
    expect(String(-bal(l, "1095"))).toBe("93373094");
    expect(trialOf(l.journals, "S", true).balanced).toBe(true);
  });
});

describe("a leaver's settlement signed off", () => {
  it("posts gratuity and leave pay, the engine's own figures", () => {
    const v = pay.settlements[0]!;
    const base = sourcesOf(d0, as("gm"), x, pay);
    const l = buildLedger({ ...base, settlements: base.settlements.map((y) =>
      ({ ...y, agreed: y.employeeId === v.employeeId })) });
    const j = l.byId.get(`auto:settle:${v.employeeId}`)!;
    expect(j.number).toBe("PR-0001");
    expect(String(j.total)).toBe(String(v.total));
    expect(String(v.total)).toBe("19170227");
    expect(j.lines.map((y) => y.account).sort())
      .toEqual(["2110", "5210", "5220"]);
  });
});

describe("a manual journal needs a reason and a second person", () => {
  const lines: [string, bigint, bigint][] = [["6120", 5000n, 0n],
    ["2020", 0n, 5000n]];
  const s1 = run(as("hr"), draft(lines));

  it("waits, and nothing is posted before the General manager signs",
    () => {
      expect(waitingJournals(s1.ledgerLog)).toHaveLength(1);
      expect(ledgerOf(s1).journals).toEqual([]);
      const mine = run(as("gm"), { ...step(gm, {}) });
      expect(mine.ledgerLog).toEqual([]);
    });

  it("refuses an unbalanced journal, a missing reason and a closed month",
    () => {
      const same = (a: Action): boolean => run(as("hr"), a).ledgerLog
        .length === 0;
      expect(same(draft([["6120", 5000n, 0n], ["2020", 0n, 4000n]])))
        .toBe(true);
      expect(same(draft([["6120", 5000n, 0n]]))).toBe(true);
      expect(same(draft(lines, "2026-08-15"))).toBe(true);
      expect(same(draft([["6120", 5000n, 5000n], ["2020", 0n, 0n]])))
        .toBe(true);
      expect(same(draft([["9999", 5000n, 0n], ["2020", 0n, 5000n]])))
        .toBe(true);
      expect(same(step(hr, { kind: "j-prepare", date: "2026-10-27",
        memo: "x", reason: " ", lines: [] }))).toBe(true);
    });

  it("is signed off by another person only, and posts MJ-0001", () => {
    const seq = s1.ledgerLog[0]!.seq;
    const own = run(s1, step(hr, { kind: "j-decide", of: seq,
      verdict: "sign", note: "" }));
    expect(own.ledgerLog).toHaveLength(1);
    const s2 = run(s1, step(gm, { kind: "j-decide", of: seq,
      verdict: "sign", note: "" }));
    const l = ledgerOf(s2);
    expect(l.journals.map((j) => j.number)).toEqual(["MJ-0001"]);
    expect(l.journals[0]!.signedBy).toBe(gm);
    expect(String(bal(l, "6120"))).toBe("5000");
    // Decided once.
    expect(run(s2, step(gm, { kind: "j-decide", of: seq,
      verdict: "decline", note: "No" })).ledgerLog).toHaveLength(2);
  });

  it("a decline needs a reason and posts nothing", () => {
    const seq = s1.ledgerLog[0]!.seq;
    const bare = run(s1, step(gm, { kind: "j-decide", of: seq,
      verdict: "decline", note: "" }));
    expect(bare.ledgerLog).toHaveLength(1);
    const s2 = run(s1, step(gm, { kind: "j-decide", of: seq,
      verdict: "decline", note: "Wrong month" }));
    expect(ledgerOf(s2).journals).toEqual([]);
    expect(waitingJournals(s2.ledgerLog)).toEqual([]);
  });

  it("reaches the General manager on To-do and the bell, then HR", () => {
    const gmS = { ...s1, role: "gm" as const };
    expect(ledgerTasks(d0, gmS).map((t) => t.id))
      .toEqual([`ledger:j:${s1.ledgerLog[0]!.seq}`]);
    expect(ledgerNotes(d0, gmS)).toHaveLength(1);
    expect(ledgerNotes(d0, { ...s1, role: "hr" })).toEqual([]);
    const seq = s1.ledgerLog[0]!.seq;
    const s2 = run(s1, step(gm, { kind: "j-decide", of: seq,
      verdict: "sign", note: "" }));
    expect(ledgerTasks(d0, { ...s2, role: "gm" })).toEqual([]);
    expect(ledgerNotes(d0, { ...s2, role: "hr" })[0]?.title)
      .toBe("Your journal was signed off");
    // The approvals inbox never moves.
    expect(waitingCount(d0, { ...s1, role: "hr" })).toBe(4);
    expect(inboxTasks(d0, gmS).some((t) => t.id.startsWith("ledger:")))
      .toBe(true);
    expect(inboxNotes(d0, gmS).some((n) => n.id.startsWith("note-ledger-")))
      .toBe(true);
  });
});

describe("a reversal is a new journal, never a deletion", () => {
  const s1 = run(as("gm"), sign);
  const id = "auto:pay-run:2026-10";
  const s2 = run(s1, step(gm, { kind: "reverse", of: id,
    reason: "Wrong month" }));
  const l = ledgerOf(s2);

  it("swaps every side and leaves the first journal", () => {
    expect(l.journals.map((j) => j.number)).toEqual(["PR-0001", "RV-0001"]);
    expect(l.byId.get(id)?.reversedBy).toBe("rev:" + s2.ledgerLog[0]!.seq);
    const r = l.journals[1]!;
    expect(r.reverses).toBe(id);
    expect(r.total).toBe(l.journals[0]!.total);
    for (const code of ["2110", "5010", "1110"]) {
      expect(bal(l, code)).toBe(0n);
    }
    expect(trialOf(l.journals, "S", true).balanced).toBe(true);
  });

  it("needs a reason, and cannot be repeated or reversed again", () => {
    expect(run(s1, step(gm, { kind: "reverse", of: id, reason: "" }))
      .ledgerLog).toHaveLength(0);
    expect(run(s2, step(gm, { kind: "reverse", of: id,
      reason: "Again" })).ledgerLog).toHaveLength(1);
    expect(run(s2, step(gm, { kind: "reverse", of: "rev:1",
      reason: "Again" })).ledgerLog).toHaveLength(1);
  });
});

describe("periods open, soft-close and close with a second person", () => {
  const ask = (to: string, by = hr): Action => step(by, { kind:
    "period-ask", period: "2026-10", to, reason: "Month end", posted: [] });

  it("will not close a month whose pay is not posted", () => {
    const l = ledgerOf(as("hr"));
    expect(closeBlocker(l, "2026-10", "soft-closed", "2026-10"))
      .toBe("run-unposted");
    const l2 = ledgerOf(run(as("hr"), sign));
    expect(closeBlocker(l2, "2026-10", "soft-closed", "2026-10"))
      .toBeNull();
    expect(closeBlocker(l2, "2026-10", "closed", "2026-10"))
      .toBe("file-uncleared");
    expect(closeBlocker(ledgerOf(run(as("hr"), sign, paid)), "2026-10",
      "closed", "2026-10")).toBeNull();
  });

  it("asks, waits, and is signed off by someone else", () => {
    const s1 = run(as("hr"), ask("soft-closed"));
    // The asker cannot decide; a closed month cannot be asked about.
    expect(run(s1, step(hr, { kind: "period-decide", of: 1,
      verdict: "sign", note: "" })).ledgerLog).toHaveLength(1);
    expect(run(as("hr"), step(hr, { kind: "period-ask",
      period: "2026-09", to: "open", reason: "x", posted: [] })).ledgerLog)
      .toHaveLength(0);
    const s2 = run(s1, step(gm, { kind: "period-decide", of: 1,
      verdict: "sign", note: "" }));
    expect(s2.ledgerLog).toHaveLength(2);
  });

  it("keeps a posted journal in its month and moves a late one on", () => {
    const s0 = run(as("hr"), sign);
    const posted = ledgerOf(s0).journals.map((j) => j.id);
    const s1 = run(s0, step(hr, { kind: "period-ask", period: "2026-10",
      to: "soft-closed", reason: "Month end", posted }),
    step(gm, { kind: "period-decide", of: 1, verdict: "sign", note: "" }),
    paid);
    const l = ledgerOf(s1);
    expect(l.byId.get("auto:pay-run:2026-10")?.period).toBe("2026-10");
    const f = l.byId.get("auto:file:2026-10")!;
    expect(f.postingDate).toBe("2026-11-01");
    expect(f.originalPeriod).toBe("2026-10");
    // A manual journal cannot go into the soft-closed month.
    expect(run(s1, draft([["6120", 5n, 0n], ["2020", 0n, 5n]]))
      .ledgerLog).toHaveLength(s1.ledgerLog.length);
  });
});

describe("every step is audited, with no amount", () => {
  it("writes one line each, without a figure", () => {
    const base = as("hr");
    const dr: Action = draft([["6120", 9876543n, 0n],
      ["2020", 0n, 9876543n]]);
    const close: Action = step(hr, { kind: "period-ask", period: "2026-10",
      to: "soft-closed", reason: "Month end", posted: [] });
    const steps: Action[] = list(sign, paid, dr, close);
    let s = base;
    for (const a of steps) {
      const before = s.auditAdded.length;
      s = run(s, a);
      expect(s.auditAdded).toHaveLength(before + 1);
    }
    const lines = s.auditAdded.map((e) => e.summary);
    expect(lines.join(" ")).not.toMatch(/98,?765|AED/);
    expect(s.auditAdded.map((e) => e.action).slice(1)).toEqual([
      "pay.ledger-file-paid", "pay.ledger-journal-prepared",
      "pay.ledger-period-asked"]);
  });
});
