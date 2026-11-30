import { addDays, fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { closeGaps, type ProCaseDraft } from "../../src/demo/pro-state";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { expiryFeed } from "../../src/people/expiry/model";
import { reconcile, world } from "../../src/payables/world";
import { handoffOf } from "../../src/pro/payables/handoff";
import { assignedPro, caseViews, proNotes } from "../../src/pro/model";
import { chequeRefs } from "../../src/pro/payables/links";
import { moneyOf } from "../../src/pro/money";

/**
 * The PRO transaction from A to Z (LEDGER 24df) on the reducers alone:
 * quotation with promised days, HR's and Finance's own acceptance, the
 * hand-off to supplier payables, how it was paid, the statement match,
 * the invoice set against both, and closing with the new end date.
 */
const d = buildDemoSource().at({});
const start: DemoState = { ...INITIAL, role: "hr" };
const asOf = d.expiry.asOf;
const hr = d.people.personas().hrId;
const gm = d.people.personas().gmId;
const visa = expiryFeed(d, start).find((r) => r.kind === "residence-visa" &&
  r.bucket !== "later")!;

function run(s: DemoState, a: Action): DemoState {
  const next = reduce(s, a);
  const e = next === s ? null : auditFor(a, s, d);
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}
const draft = (s: DemoState): ProCaseDraft => ({ seq: s.nextPro,
  token: d.pro.token(visa.id, s.nextPro), ref: d.pro.reference(s.nextPro),
  rowId: visa.id, pro: assignedPro(d, s)!, sharedBy: hr, sharedRole: "hr",
  sharedOn: asOf, note: "", deadline: d.pro.deadline(visa), urgency: "high",
  requestType: d.pro.requestType(visa.kind) });
const quoteOf = (kind: "quotation" | "invoice", total: bigint,
  days: number | null, caseId: string, name = "q.pdf") => ({
  type: "pro-quote" as const, quote: { caseId, kind, days, total: fils(total),
    fees: { government: fils(total - 5000n), service: fils(5000n),
      typing: fils(0n) }, description: `Fees ${kind}`,
    validUntil: "2026-12-30", fileName: name, fileSize: "1 kB",
    who: "PRO", on: asOf } });
const hrSign = (quoteId: string): Action => ({ type: "pro-decide",
  decision: { quoteId, outcome: "signed-off", by: hr, role: "hr", on: asOf,
    reason: "" } });
const finSign = (quoteId: string, by = gm): Action =>
  ({ type: "pro-fin-decide", decision: { quoteId, outcome: "signed-off",
    by, role: "gm", on: asOf, reason: "" } });

/** Shared, quoted for 15,000 fils over 10 days, both accepted. */
function accepted(): DemoState {
  let s = run(start, { type: "pro-share", draft: draft(start) });
  const id = s.proCases[0]!.id;
  s = run(s, quoteOf("quotation", 15000n, 10, id));
  s = run(s, hrSign(s.proQuotes[0]!.id));
  return run(s, finSign(s.proQuotes[0]!.id));
}
const view = (s: DemoState) => caseViews(d, s)[0]!;

/** Sent to payables and walked to "paid" in a batch. */
function paid(): DemoState {
  let s = accepted();
  for (const a of handoffOf(d, s, view(s))!.actions) s = run(s, a);
  const ch = s.payables.changes[0]!;
  s = run(s, { type: "pay-acct-decide", id: ch.id, verdict: "sign-off",
    by: gm, on: asOf });
  const bill = s.payables.bills[0]!;
  s = run(s, { type: "pay-bill-decide", id: bill.id, verdict: "sign-off",
    by: gm, on: asOf, reason: "" });
  s = run(s, { type: "pay-batch-create", billIds: [bill.id], by: hr,
    on: asOf });
  const b = s.payables.batches[0]!;
  s = run(s, { type: "pay-batch-decide", id: b.id, verdict: "sign-off",
    by: gm, on: asOf, reason: "" });
  return run(s, { type: "pay-batch-paid", id: b.id, by: hr, on: asOf });
}
const transfer = (s: DemoState): DemoState => run(s, { type: "pro-pay",
  payment: { caseId: s.proCases[0]!.id, method: "transfer", chequeNo: "",
    chequeFile: null, by: hr, role: "hr", on: asOf } });

describe("the promised duration and the two acceptances", () => {
  it("keeps the promised days and dates the promise from Finance", () => {
    const m = moneyOf(accepted(), "pc-1");
    expect(m.days).toBe(10);
    expect(m.promisedBy).toBe(addDays(asOf, 10));
    expect(m.stage).toBe("handoff");
  });

  it("refuses a quotation without whole days from 1 to 365", () => {
    const s = run(start, { type: "pro-share", draft: draft(start) });
    for (const days of [0, 366, 2.5]) {
      expect(run(s, quoteOf("quotation", 15000n, days, "pc-1")))
        .toBe(s);
    }
  });

  it("makes Finance a different person from HR, and after HR", () => {
    let s = run(start, { type: "pro-share", draft: draft(start) });
    s = run(s, quoteOf("quotation", 15000n, 10, "pc-1"));
    const q = s.proQuotes[0]!.id;
    expect(run(s, finSign(q))).toBe(s);
    s = run(s, hrSign(q));
    expect(run(s, finSign(q, hr))).toBe(s);
    const done = run(s, finSign(q));
    expect(done.proFinance[q]!.by).toBe(gm);
    expect(done.proFinance[q]!.on).toBe(asOf);
    expect(run(done, finSign(q))).toBe(done);
  });

  it("takes HR's decision back only until Finance has accepted", () => {
    const s = accepted();
    const q = s.proQuotes[0]!.id;
    expect(run(s, { type: "pro-undecide", quoteId: q })).toBe(s);
    const back = run(s, { type: "pro-fin-undecide", quoteId: q });
    expect(back.proFinance[q]).toBeUndefined();
    expect(run(back, { type: "pro-undecide", quoteId: q })
      .proDecisions[q]).toBeUndefined();
  });

  it("drives the reminders from the promised date", () => {
    const early = view(accepted()).reminders;
    const due = addDays(asOf, 10);
    expect(early.map((r) => r.on)).toEqual([addDays(due, -3),
      addDays(due, -1), addDays(due, 1)]);
  });
});

describe("the hand-off to supplier payables", () => {
  it("makes the firm a supplier and the quotation a bill on the ref", () => {
    let s = accepted();
    const h = handoffOf(d, s, view(s))!;
    for (const a of h.actions) s = run(s, a);
    const bill = s.payables.bills[0]!;
    expect(s.payables.suppliers[0]!.name).toBe(view(s).case.pro.name);
    expect(bill.number).toBe(view(s).case.ref);
    expect(bill.state).toBe("waiting");
    expect(bill.lines.reduce((n, l) => n + l.net, 0)).toBe(15000);
    expect(s.proHandoffs["pc-1"]!.billId).toBe(bill.id);
    expect(moneyOf(s, "pc-1").stage).toBe("payable");
  });

  it("reuses the firm when it is already a supplier, and only once", () => {
    let s = accepted();
    for (const a of handoffOf(d, s, view(s))!.actions) s = run(s, a);
    expect(handoffOf(d, s, view(s))).toBeNull();
    expect(s.payables.suppliers).toHaveLength(1);
  });

  it("does not hand off before Finance accepts", () => {
    let s = run(start, { type: "pro-share", draft: draft(start) });
    s = run(s, quoteOf("quotation", 15000n, 10, "pc-1"));
    s = run(s, hrSign(s.proQuotes[0]!.id));
    expect(handoffOf(d, s, view(s))).toBeNull();
  });
});

describe("payment, the statement and the invoice", () => {
  it("records a bank transfer only once payables shows it paid", () => {
    let s = accepted();
    for (const a of handoffOf(d, s, view(s))!.actions) s = run(s, a);
    expect(transfer(s)).toBe(s);
    s = transfer(paidFrom(s));
    expect(s.proPayments["pc-1"]!.method).toBe("transfer");
    expect(moneyOf(s, "pc-1").stage).toBe("work");
  });

  it("matches a transfer on the statement by batch reference", () => {
    let s = transfer(paid());
    expect(moneyOf(s, "pc-1").bank).toBe("waiting");
    const ref = s.payables.batches[0]!.ref;
    s = run(s, { type: "pay-stmt-add", date: asOf, text: `TRF ${ref}`,
      amount: 15000, by: hr });
    expect(moneyOf(s, "pc-1").bank).toBe("matched");
    expect(moneyOf(s, "pc-1").bankOn).toBe(asOf);
  });

  it("needs a cheque number and a copy, and matches by the number", () => {
    const s = paid();
    const pay = (no: string, file: { name: string; size: string } | null) =>
      run(s, { type: "pro-pay", payment: { caseId: "pc-1",
        method: "cheque", chequeNo: no, chequeFile: file, by: hr,
        role: "hr", on: asOf } });
    expect(pay("", { name: "c.pdf", size: "9 kB" })).toBe(s);
    expect(pay("000412", null)).toBe(s);
    let c = pay("000412", { name: "c.pdf", size: "9 kB" });
    expect(c.proPayments["pc-1"]!.chequeNo).toBe("000412");
    c = run(c, { type: "pay-stmt-add", date: asOf, text: "CHQ 000412",
      amount: 15000, by: hr });
    expect(moneyOf(c, "pc-1").bank).toBe("matched");
    expect(reconcile(world(c.payables)).matched.map((m) => m.batchId))
      .not.toContain(c.payables.batches[0]!.id);
    expect(Object.values(chequeRefs(c))).toEqual(["000412"]);
  });

  it("takes an invoice only after both acceptances and the work", () => {
    let s = transfer(paid());
    const inv = (t: bigint) => quoteOf("invoice", t, null, "pc-1", "i.pdf");
    expect(run(s, inv(15000n))).toBe(s);
    s = run(s, { type: "pro-move", move: { caseId: "pc-1",
      step: "in-progress", by: "pro", who: "PRO", on: asOf } });
    s = run(s, { type: "pro-move", move: { caseId: "pc-1",
      step: "returned", by: "pro", who: "PRO", on: asOf } });
    expect(moneyOf(s, "pc-1").stage).toBe("invoice");
    s = run(s, inv(15000n));
    expect(moneyOf(s, "pc-1").match!.flags).toEqual([]);
  });

  it("flags a different total and a duplicate", () => {
    let s = transfer(paid());
    for (const step of ["in-progress", "returned"] as const) {
      s = run(s, { type: "pro-move", move: { caseId: "pc-1", step,
        by: "pro", who: "PRO", on: asOf } });
    }
    s = run(s, quoteOf("invoice", 16000n, null, "pc-1", "i.pdf"));
    expect(moneyOf(s, "pc-1").match!.flags).toEqual(["differs-quote",
      "differs-paid"]);
    expect(moneyOf(s, "pc-1").match!.diffQuote).toBe(1000n);
    const first = s.proQuotes.find((q) => q.kind === "invoice")!;
    s = run(s, { type: "pro-decide", decision: { quoteId: first.id,
      outcome: "declined", by: hr, role: "hr", on: asOf, reason: "no" } });
    s = run(s, quoteOf("invoice", 16000n, null, "pc-1", "i2.pdf"));
    expect(moneyOf(s, "pc-1").match!.flags).toContain("duplicate");
  });
});

/** The walked-through payables part, from a state that was handed off. */
function paidFrom(s0: DemoState): DemoState {
  let s = s0;
  const ch = s.payables.changes[0]!;
  s = run(s, { type: "pay-acct-decide", id: ch.id, verdict: "sign-off",
    by: gm, on: asOf });
  const bill = s.payables.bills[0]!;
  s = run(s, { type: "pay-bill-decide", id: bill.id, verdict: "sign-off",
    by: gm, on: asOf, reason: "" });
  s = run(s, { type: "pay-batch-create", billIds: [bill.id], by: hr,
    on: asOf });
  s = run(s, { type: "pay-batch-decide", id: s.payables.batches[0]!.id,
    verdict: "sign-off", by: gm, on: asOf, reason: "" });
  return run(s, { type: "pay-batch-paid", id: s.payables.batches[0]!.id,
    by: hr, on: asOf });
}

describe("closing with the new end date", () => {
  function ready(): DemoState {
    let s = transfer(paid());
    for (const step of ["in-progress", "returned"] as const) {
      s = run(s, { type: "pro-move", move: { caseId: "pc-1", step,
        by: "pro", who: "PRO", on: asOf } });
    }
    s = run(s, quoteOf("invoice", 15000n, null, "pc-1", "i.pdf"));
    const inv = s.proQuotes.find((q) => q.kind === "invoice")!;
    return run(s, hrSign(inv.id));
  }
  const close = (s: DemoState, day: string | undefined) => run(s,
    { type: "pro-move", move: { caseId: "pc-1", step: "closed", by: "hr",
      who: "HR", on: asOf,
      ...(day === undefined ? {} : { expiresOn: day }) } });

  it("will not close with the money side open", () => {
    const s = accepted();
    expect(closeGaps(s, "pc-1")).toEqual(["handoff", "payment", "invoice"]);
    expect(closeGaps(ready(), "pc-1")).toEqual([]);
  });

  it("needs a new end date after today", () => {
    const s = ready();
    expect(close(s, undefined)).toBe(s);
    expect(close(s, asOf)).toBe(s);
    expect(close(s, "not-a-date")).toBe(s);
  });

  it("writes the new end date back to the paper, and undoes it", () => {
    const s = close(ready(), "2028-03-01");
    const row = expiryFeed(d, s).find((r) => r.id === visa.id)!;
    expect(row.expiresOn).toBe("2028-03-01");
    expect(row.daysLeft).toBeGreaterThan(90);
    expect(row.bucket).toBe("later");
    const m = s.proMoves.find((x) => x.step === "closed")!;
    const back = run(s, { type: "pro-unmove", id: m.id });
    expect(expiryFeed(d, back).find((r) => r.id === visa.id)!.expiresOn)
      .toBe(visa.expiresOn);
  });

  it("dates every step on the case and says them in the history", () => {
    const v = view(close(ready(), "2028-03-01"));
    expect(v.milestones.map((x) => x.on !== null)).toEqual(
      [true, true, true, true, true, true, true]);
    const what = v.history.map((h) => h.what).join("|");
    expect(what).toContain("Finance accepted");
    expect(what).toContain("sent to supplier payables");
    expect(what).toContain("Paid by bank transfer");
    expect(what).toContain("new end date");
  });

  it("leaves one audit line per money step, with no amount", () => {
    const s = close(ready(), "2028-03-01");
    const acts = s.auditAdded.map((e) => e.action);
    for (const k of ["finance-accepted", "handed-to-payables",
      "paid-transfer", "step-closed"]) {
      expect(acts).toContain(`people.pro-${k}`);
    }
    expect(s.auditAdded.map((e) => e.summary).join(" "))
      .not.toMatch(/\d,\d{3}|AED/);
  });
});

describe("the bell for HR and Finance", () => {
  it("tells Finance a quotation waits, and HR when Finance accepted", () => {
    let s = run(start, { type: "pro-share", draft: draft(start) });
    s = run(s, quoteOf("quotation", 15000n, 10, "pc-1"));
    s = run(s, hrSign(s.proQuotes[0]!.id));
    const fin = { ...s, role: "gm" as const };
    expect(proNotes(d, fin).map((n) => n.title)).toContain(
      "A PRO quotation waits for Finance's acceptance");
    s = run(s, finSign(s.proQuotes[0]!.id));
    expect(proNotes(d, s).map((n) => n.title)).toContain(
      "Finance accepted the PRO quotation as quoted");
    expect(proNotes(d, s).find((n) => n.title.startsWith("Finance acc"))!
      .ar!.title).toMatch(/[؀-ۿ]/);
  });
});

describe("a declined bill and a declined acceptance", () => {
  it("lets the declined bill be taken off and sent again", () => {
    let s = accepted();
    for (const a of handoffOf(d, s, view(s))!.actions) s = run(s, a);
    const id = s.proHandoffs["pc-1"]!.billId;
    expect(run(s, { type: "pro-unhandoff", caseId: "pc-1" })).toBe(s);
    s = run(s, { type: "pay-bill-decide", id, verdict: "decline",
      by: gm, reason: "Wrong account" } as Action);
    expect(s.payables.bills.find((b) => b.id === id)!.state)
      .toBe("declined");
    s = run(s, { type: "pro-unhandoff", caseId: "pc-1" });
    expect(s.proHandoffs["pc-1"]).toBeUndefined();
    expect(handoffOf(d, s, view(s))).not.toBeNull();
  });

  it("lets the PRO quote again after Finance declines", () => {
    let s = run(start, { type: "pro-share", draft: draft(start) });
    s = run(s, quoteOf("quotation", 15000n, 10, "pc-1"));
    s = run(s, hrSign(s.proQuotes[0]!.id));
    s = run(s, { type: "pro-fin-decide", decision: { quoteId: "pq-2",
      outcome: "declined", by: gm, role: "gm", on: asOf,
      reason: "Too high" } });
    const m = moneyOf(s, "pc-1");
    expect(m.declinedByFinance).toBe(true);
    expect(m.financeReason).toBe("Too high");
    expect(closeGaps(s, "pc-1")).toContain("finance");
    const before = s.proQuotes.length;
    s = run(s, quoteOf("quotation", 12000n, 8, "pc-1", "q2.pdf"));
    expect(s.proQuotes).toHaveLength(before + 1);
  });
});
