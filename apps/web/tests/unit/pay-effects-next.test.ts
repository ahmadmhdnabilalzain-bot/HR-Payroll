import { fils, type Fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { askById, stepsFor } from "../../src/asks/model";
import { auditFor } from "../../src/demo/audit-actions";
import {
  approvalItems,
  decideAction,
  decisionsFor,
  undoAction,
  waitingCount,
} from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { fxItems, nextJournal } from "../../src/payfx/effects";
import { buildPayFx } from "../../src/payfx/engine";

const d = buildDemoData();
const fx = buildPayFx();
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const id = (role: Role): string => personFor(d, role);
const nameOf = (x: string): string => d.people.person(x)?.name.en ?? x;

/** People paid in the next run, with no special case in their pay. */
const payable = d.people.people().map((p) => p.id).filter((x) =>
  fx.nextRun(fxItems(INITIAL, fx.ctx).concat([{
    id: "probe", kind: "claim", employeeId: x, label: "", amount: fils(1n),
    direction: "pay", wage: false, months: null, principal: null,
    href: "" }])).people[0]?.paid === true).slice(0, 4);

/** Who the engine lets take a new instalment (not already at a cap). */
const room = (x: string): boolean => {
  const l = fx.nextRun([{ id: "p", kind: "loan", employeeId: x,
    label: "", amount: fils(100n), direction: "take", wage: false,
    months: 1, principal: fils(100n), href: "" }]).people[0]!.lines[0]!;
  return l.deferred === 0n;
};
const free = d.people.people().map((p) => p.id).filter((x) =>
  payable.includes(x) && room(x));
const capped = d.people.people().map((p) => p.id).filter((x) =>
  payable.includes(x) && !room(x));

/** A claim sent by `who`, signed through its whole chain. */
function signedClaim(s0: DemoState, who: string, amount: bigint)
  : DemoState {
  let s = as(s0, "employee");
  const ch = d.signing.chain("expense", who, stepsFor(d, s, "expense"),
    amount);
  s = reduce(s, { type: "ask-new", draft: { templateId: "expense-claim",
    name: "Expense claim", body: "", letterhead: "plain", showsPay: false,
    type: "expense", employeeId: who, choices: {}, addressee: "",
    chain: ch.steps, workingDays: ch.workingDays, sentOn: d.signing.asOf,
    by: who, role: "employee", claim: { kind: "Travel",
      date: "2026-10-20", amount: fils(amount), note: "" } } });
  const a = s.catAsks[0]!;
  for (const step of ch.steps) {
    const p = askById(s, a.id)!.progress;
    const role: Role = step.role.startsWith("line") ? "manager"
      : step.role === "gm" ? "gm" : "hr";
    s = reduce(as(s, role), { type: "ask-mark", mark: { askId: a.id,
      order: p.current!.order, verdict: "signed", by: id(role),
      name: nameOf(id(role)), title: "", role, on: d.signing.asOf,
      comment: null } });
  }
  return s;
}

const send = (s: DemoState, kind: "loan" | "advance" | "correction",
  employeeId: string, amount: bigint, months: number | null): DemoState =>
  reduce(as(s, "hr"), { type: "pay-request", draft: { kind, employeeId,
    amount: fils(amount), months, month: "November 2026", effective: null,
    reason: "Test", requestedOn: "2026-10-27", makerId: id("hr"),
    checkerId: id("gm") } });

const decideAs = (s: DemoState, approvalId: string, role: Role)
  : DemoState => reduce(as(s, role), { type: "decide", id: approvalId,
  verdict: "approve" });

const itemsOf = (s: DemoState) => fxItems(s, fx.ctx);

describe("a signed-off expense claim changes net by exactly its amount",
  () => {
    it.each([[1n], [8500n], [99999n], [250000n]])(
      "claim of %s fils", (x) => {
        const who = payable[0]!;
        const s = signedClaim(INITIAL, who, x);
        const n = fx.nextRun(itemsOf(s));
        const p = n.people.find((q) => q.employeeId === who)!;
        expect(p.net - p.baseNet).toBe(x);
        expect(p.gross).toBe(p.baseGross);
        expect(n.net - n.baseNet).toBe(x);
        expect(nextJournal(n, itemsOf(s)).balanced).toBe(true);
      });

    it("a claim still waiting for a signature changes nothing", () => {
      const s = signedClaim(INITIAL, payable[0]!, 8500n);
      const waiting = { ...s, askMarks: s.askMarks.slice(0, 1) };
      expect(itemsOf(waiting)).toEqual([]);
    });
  });

describe("corrections, bonus, loans and fines in the next run", () => {
  it.each([[250000n], [1234n]])("a correction of %s adds exactly that",
    (x) => {
      const who = payable[1]!;
      let s = send(INITIAL, "correction", who, x, null);
      expect(itemsOf(s)).toEqual([]);
      s = decideAs(s, s.payRequests[0]!.approvalId, "gm");
      const p = fx.nextRun(itemsOf(s)).people[0]!;
      expect(p.net - p.baseNet).toBe(x);
      expect(p.gross - p.baseGross).toBe(x);
    });

  it("a declined or withdrawn request changes nothing", () => {
    let s = send(INITIAL, "correction", payable[1]!, 5000n, null);
    s = reduce(as(s, "gm"), { type: "decide", id:
      s.payRequests[0]!.approvalId, verdict: "decline",
      reason: "Not in the plan" });
    expect(itemsOf(s)).toEqual([]);
    s = send(INITIAL, "correction", payable[1]!, 5000n, null);
    s = reduce(s, { type: "pay-withdraw", id: s.payRequests[0]!.id });
    expect(itemsOf(decideAs(s, s.payRequests[0]!.approvalId, "gm")))
      .toEqual([]);
  });

  it.each([[600000n, 6], [100000n, 4], [20000n, 2]])(
    "a loan of %s over %s months takes the instalment within the caps",
    (principal, months) => {
      const who = free[0]!;
      let s = send(INITIAL, "loan", who, principal, months);
      s = decideAs(s, s.payRequests[0]!.approvalId, "gm");
      const n = fx.nextRun(itemsOf(s));
      const p = n.people[0]!;
      const line = p.lines[0]!;
      const instalment = line.requested;
      expect(line.amount).toBe(-(instalment - line.deferred));
      expect(p.net - p.baseNet).toBe(line.amount);
      expect(line.deferred >= 0n && line.deferred <= instalment).toBe(true);
      // Salaries here are far above the caps for these amounts.
      expect(p.net - p.baseNet).toBe(-instalment);
      expect(nextJournal(n, itemsOf(s)).balanced).toBe(true);
    });

  it("a loan larger than the limits allow is capped, never over-taken",
    () => {
      const who = free[0]!;
      let s = send(INITIAL, "loan", who, 9_000_000_00n, 1);
      s = decideAs(s, s.payRequests[0]!.approvalId, "gm");
      const p = fx.nextRun(itemsOf(s)).people[0]!;
      const line = p.lines[0]!;
      expect(line.deferred > 0n).toBe(true);
      expect(-line.amount + line.deferred).toBe(line.requested);
      // The engine's overall cap is half of the wage earned.
      expect(-line.amount <= p.baseGross / 2n).toBe(true);
    });

  it("someone already at the deduction cap takes nothing more now", () => {
    const who = capped[0] ?? payable[0]!;
    let s = send(INITIAL, "loan", who, 120000n, 6);
    s = decideAs(s, s.payRequests[0]!.approvalId, "gm");
    const line = fx.nextRun(itemsOf(s)).people[0]!.lines[0]!;
    expect(-line.amount + line.deferred).toBe(line.requested);
    if (capped.length > 0) expect(line.amount).toBe(0n);
  });

  it("a recovered fine is taken as a violation deduction, capped", () => {
    const f = fx.ctx.fines[0]!;
    const s = reduce(INITIAL, { type: "fine-decide", id: f.id,
      decision: { choice: "recover", reason: "Driver accepted it",
        by: id("hr"), on: "2026-10-27" } });
    const n = fx.nextRun(itemsOf(s));
    const p = n.people.find((q) => q.employeeId === f.employeeId)!;
    const line = p.lines[0]!;
    expect(-line.amount + line.deferred).toBe(f.amount);
    expect(p.net - p.baseNet).toBe(line.amount);
    expect(-line.amount <= f.amount).toBe(true);
    // "The company pays" takes nothing.
    const bank = reduce(INITIAL, { type: "fine-decide", id: f.id,
      decision: { choice: "bank", by: id("hr"), on: "2026-10-27" } });
    expect(itemsOf(bank)).toEqual([]);
  });

  it("a signed-off bonus run adds nothing: it is an Other payment", () => {
    const rows = fx.ctx.bonusRows.slice(0, 2);
    const run = { id: "bonus-run-1", planId: "p", label: "Q3", scope:
      "all" as const, ids: rows.map((r) => r.employeeId),
    created: { by: id("hr"), role: "hr" as const, on: "2026-10-27" },
    sent: { by: id("hr"), role: "hr" as const, on: "2026-10-27" },
    decision: { by: id("gm"), role: "gm" as const, on: "2026-10-27",
      verdict: "signed" as const },
    totals: { count: 2, gross: fils(0n), net: fils(0n) } };
    const s: DemoState = { ...INITIAL, bonusRuns: [run] };
    const n = fx.nextRun(itemsOf(s));
    expect(itemsOf(s)).toEqual([]);
    expect(n.people.filter((q) => rows.some((r) =>
      r.employeeId === q.employeeId))).toEqual([]);
    expect(n.net).toBe(n.baseNet);
  });

  it("mixed effects keep the journal balanced", () => {
    let s = signedClaim(INITIAL, payable[0]!, 8500n);
    s = send(s, "loan", payable[1]!, 120000n, 6);
    s = decideAs(s, s.payRequests[0]!.approvalId, "gm");
    s = send(s, "correction", payable[2]!, 7777n, null);
    s = decideAs(s, s.payRequests[0]!.approvalId, "gm");
    const n = fx.nextRun(itemsOf(s));
    const j = nextJournal(n, itemsOf(s));
    expect(j.balanced).toBe(true);
    expect(n.net - n.baseNet).toBe(n.payments - n.taken);
  });
});

describe("a request reaches the General manager", () => {
  const sent = send(INITIAL, "loan", free[0]!, 120000n, 6);
  const ap = sent.payRequests[0]!.approvalId;

  it("is a decision, a To-do and a bell note for the checker", () => {
    const gm = as(sent, "gm");
    expect(decisionsFor(d, gm).map((a) => a.id)).toContain(ap);
    expect(waitingCount(d, gm)).toBe(waitingCount(d, as(INITIAL, "gm")) + 1);
    expect(inboxTasks(d, gm).some((t) => !t.done &&
      t.title.startsWith("Sign off: Loan"))).toBe(true);
    expect(inboxNotes(d, gm).some((n) =>
      n.title.includes("waits for your sign-off"))).toBe(true);
    // The maker does not decide it.
    expect(decisionsFor(d, as(sent, "hr")).map((a) => a.id))
      .not.toContain(ap);
    // IT sees nothing of it.
    expect(inboxTasks(d, as(sent, "it")).some((t) =>
      t.title.startsWith("Sign off: Loan"))).toBe(false);
  });

  it("closes everywhere once decided, and the audit says so", () => {
    const item = approvalItems(d, sent).find((a) => a.id === ap)!;
    const act = decideAction(d, "gm", item, { verdict: "approve" });
    const done = reduce(as(sent, "gm"), act);
    expect(decisionsFor(d, done).map((a) => a.id)).not.toContain(ap);
    expect(inboxTasks(d, done).some((t) => !t.done &&
      t.title.startsWith("Sign off: Loan"))).toBe(false);
    const line = auditFor(act, as(sent, "gm"), d)!;
    expect(line.summary).toContain("signed off Loan");
    expect(line.summary).not.toMatch(/time off|AED|\d{3}/);
    expect(reduce(done, undoAction(item)).decided[ap]).toBeUndefined();
  });

  it("sending, withdrawing and a fine decision write audit lines", () => {
    const hr = as(INITIAL, "hr");
    const draft = { kind: "loan" as const, employeeId: payable[2]!,
      amount: fils(1n), months: 1, month: null, effective: null,
      reason: "", requestedOn: "2026-10-27", makerId: id("hr"),
      checkerId: id("gm") };
    expect(auditFor({ type: "pay-request", draft }, hr, d)!.action)
      .toBe("pay.request-sent");
    expect(auditFor({ type: "pay-withdraw", id: sent.payRequests[0]!.id },
      sent, d)!.action).toBe("pay.request-withdrawn");
    expect(auditFor({ type: "fine-decide", id: "f", decision: {
      choice: "recover", reason: "Driver accepted it", by: id("hr"),
      on: "2026-10-27" } }, hr, d)!
      .action).toBe("pay.fine-decided");
  });

  it("a bonus run sent for sign-off reaches the GM and can be signed", () => {
    const rows = fx.ctx.bonusRows.slice(0, 1);
    const run = { id: "bonus-run-1", planId: "p", label: "Q3", scope:
      "all" as const, ids: rows.map((r) => r.employeeId),
    created: { by: id("hr"), role: "hr" as const, on: "2026-10-27" },
    sent: { by: id("hr"), role: "hr" as const, on: "2026-10-27" },
    decision: null, totals: { count: 1, gross: fils(0n), net: fils(0n) } };
    const s: DemoState = { ...INITIAL, bonusRuns: [run] };
    const gm = as(s, "gm");
    const item = decisionsFor(d, gm).find((a) => a.id ===
      "bonus-ap:bonus-run-1")!;
    expect(item).toBeDefined();
    const done = reduce(gm, decideAction(d, "gm", item,
      { verdict: "approve" }));
    expect(done.bonusRuns[0]!.decision?.verdict).toBe("signed");
    expect(decisionsFor(d, done).length).toBe(decisionsFor(d, gm).length - 1);
  });
});

describe("amounts are never written into plain text", () => {
  it("task, note and approval titles carry no figure", () => {
    const s = as(send(INITIAL, "loan", payable[2]!, 123456n, 6), "gm");
    const text = [...inboxTasks(d, s).map((t) => `${t.title} ${t.detail}`),
      ...inboxNotes(d, s).map((n) => `${n.title} ${n.body}`),
      ...approvalItems(d, s).map((a) => a.title.en)]
      .filter((x) => /^(Sign off: Loan|Loan)/.test(x) ||
        x.includes("Loan for")).join("\n");
    expect(text).not.toBe("");
    expect(text).not.toMatch(/1,?234|AED/);
  });
});

export type { Fils };
