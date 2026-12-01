import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { approvalItems } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import type { ProCaseDraft } from "../../src/demo/pro-state";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { expiryFeed } from "../../src/people/expiry/model";
import {
  activeCaseFor,
  assignedPro,
  buildEmail,
  buildPackage,
  caseViews,
  draftReply,
  missing,
  proNotes,
  quoteFlags,
  reminderPlan,
  stepOf,
} from "../../src/pro/model";
import { buildReportsSource } from "../../src/reports/source";
import { findMoney } from "../../src/ui/moneyScan";


const src = buildDemoSource();
const d = src.at({});
const start: DemoState = { ...INITIAL, role: "hr" };
const rows = expiryFeed(d, start);
const visa = rows.find((r) => r.kind === "residence-visa" &&
  r.bucket !== "later")!;
const asOf = d.expiry.asOf;
const hrId = d.people.personas().hrId;

/** What the provider does: the action, then its audit line. */
function run(s: DemoState, a: Action): DemoState {
  const next = reduce(s, a);
  const e = next === s ? null : auditFor(a, s, d);
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}

function draftFor(s: DemoState, rowId = visa.id): ProCaseDraft {
  const seq = s.nextPro;
  return { seq, token: d.pro.token(rowId, seq), ref: d.pro.reference(seq),
    rowId, pro: assignedPro(d, s)!, sharedBy: hrId, sharedRole: "hr",
    sharedOn: asOf, note: "Please renew.", deadline: d.pro.deadline(visa),
    urgency: "high", requestType: d.pro.requestType(visa.kind) };
}

const shared = (): DemoState =>
  run(start, { type: "pro-share", draft: draftFor(start) });
const caseId = (s: DemoState): string => s.proCases[0]!.id;

describe("the case package", () => {
  it("builds for every paper in the feed, from the data alone", () => {
    for (const r of rows) {
      const pkg = buildPackage(d, r, { ref: "PRO-2026-0001", note: "" });
      expect(pkg.docs.length, r.id).toBeGreaterThan(0);
      expect(pkg.requestType).toBe(d.pro.requestType(r.kind));
      expect((pkg.person === null), r.id).toBe(r.employeeId === null);
    }
  });

  it("carries the employee details the PRO needs, masked", () => {
    const pkg = buildPackage(d, visa, { ref: "PRO-2026-0001", note: "" });
    expect(pkg.person!.name).toBe(visa.holderName);
    expect(pkg.person!.nationality).not.toBe("");
    expect(pkg.person!.jobTitle).not.toBe("");
    expect(pkg.person!.passportNumber).toMatch(/\*{4}/);
    expect(pkg.person!.sponsor).toBe(d.companyName.en);
    expect(pkg.paper.number).toMatch(/\*{4}/);
  });

  it("lists what is on file and what is missing, by paper type", () => {
    const pkg = buildPackage(d, visa, { ref: "PRO-2026-0001", note: "" });
    expect(pkg.docs.map((x) => x.id)).toContain("passport-copy");
    expect(missing(pkg).map((x) => x.id)).toContain("medical-fitness");
    const lic = rows.find((r) => r.kind === "trade-licence")!;
    expect(buildPackage(d, lic, { ref: "x", note: "" }).docs.map((x) =>
      x.id)).toContain("lease");
  });

  it("holds no pay, bank account, ID number or amount", () => {
    for (const r of rows) {
      const pkg = buildPackage(d, r, { ref: "PRO-2026-0001",
        note: "A note." });
      const email = buildEmail(pkg, assignedPro(d, start)!,
        "https://demo.test/#/pro/t", { name: "A", role: "HR" },
        d.companyName.en);
      const text = JSON.stringify(pkg) + email.body + email.subject;
      expect(findMoney(text), r.id).toEqual([]);
      expect(text).not.toMatch(/salary|basic|allowance|IBAN|AE\d{12}/i);
      expect(text).not.toMatch(/784-\d{4}/);
    }
  });

  it("writes the email with To, Subject, the case and the link", () => {
    const pkg = buildPackage(d, visa, { ref: "PRO-2026-0001", note: "N" });
    const pro = assignedPro(d, start)!;
    const e = buildEmail(pkg, pro, "https://demo.test/#/pro/c1-abc",
      { name: "A. Person", role: "HR" }, d.companyName.en);
    expect(e.to).toContain(pro.email);
    expect(e.subject).toContain("PRO-2026-0001");
    expect(e.body).toContain("#/pro/c1-abc");
    expect(e.body).toContain("This link opens only this case.");
    expect(e.body).toContain("Documents attached from our record");
  });
});

describe("the assigned PRO", () => {
  it("is a fictional firm by default, changeable, or none", () => {
    expect(assignedPro(d, start)!.email).toMatch(/\.example$/);
    const other = d.pro.directory[1]!;
    const s = run(start, { type: "pro-set", pro: other });
    expect(assignedPro(d, s)!.id).toBe(other.id);
    expect(assignedPro(d, run(s, { type: "pro-set", pro: "none" })))
      .toBeNull();
    expect(s.auditAdded.at(-1)!.action).toBe("setup.pro-assigned");
  });
});

describe("the case state machine", () => {
  it("runs shared to closed, one audit line per step", () => {
    let s = shared();
    const id = caseId(s);
    expect(stepOf(s, s.proCases[0]!)).toBe("shared");
    s = run(s, { type: "pro-seen", caseId: id, on: asOf });
    expect(stepOf(s, s.proCases[0]!)).toBe("seen");
    s = run(s, { type: "pro-quote", quote: { caseId: id, kind: "quotation",
      days: 5,
      fees: { government: fils(10000n), service: fils(5000n),
        typing: fils(0n) }, total: fils(15000n), description: "Fees",
      validUntil: "2026-11-26", fileName: "q.pdf", fileSize: "1 kB",
      who: "PRO", on: asOf } });
    expect(stepOf(s, s.proCases[0]!)).toBe("quoted");
    const qid = s.proQuotes[0]!.id;
    s = run(s, { type: "pro-decide", decision: { quoteId: qid,
      outcome: "signed-off", by: hrId, role: "hr", on: asOf, reason: "" } });
    expect(stepOf(s, s.proCases[0]!)).toBe("signed-off");
    expect(caseViews(d, s)[0]!.readyToPay).not.toBeNull();
    const move = (step: "in-progress" | "returned" | "closed",
      by: "pro" | "hr" = "pro"): Action => ({ type: "pro-move",
      move: { caseId: id, step, by, who: "x", on: asOf } });
    s = run(s, move("in-progress"));
    s = run(s, move("returned"));
    const closing = (): Action => { const m = move("closed", "hr");
      if (m.type !== "pro-move") return m;
      const next: Action = { ...m, move: { ...m.move,
        expiresOn: "2028-03-01" } };
      return next; };
    // An accepted quotation keeps the case open until Finance, payment
    // and invoice are done (LEDGER 24df); see pro-transaction.test.ts.
    expect(run(s, closing())).toBe(s);
    s = run(s, { type: "pro-undecide", quoteId: qid });
    s = run(s, closing());
    expect(stepOf(s, s.proCases[0]!)).toBe("closed");
    expect(s.auditAdded.map((x) => x.action)).toEqual([
      "people.pro-shared", "people.pro-seen", "people.pro-quote",
      "people.pro-quote-signed-off", "people.pro-step-in-progress",
      "people.pro-step-returned", "people.pro-decision-undone",
      "people.pro-step-closed"]);
  });

  it("refuses illegal and repeated moves without an audit line", () => {
    let s = shared();
    const id = caseId(s);
    const lines = s.auditAdded.length;
    const move = (step: "returned" | "closed", by: "pro" | "hr"): Action =>
      ({ type: "pro-move", move: { caseId: id, step, by, who: "x",
        on: asOf } });
    expect(run(s, move("returned", "pro"))).toBe(s);
    expect(run(s, move("closed", "hr"))).toBe(s);
    expect(run(s, { type: "pro-share", draft: draftFor(s) })).toBe(s);
    s = run(s, { type: "pro-seen", caseId: id, on: asOf });
    const again = run(s, { type: "pro-seen", caseId: id, on: asOf });
    expect(again).toBe(s);
    expect(s.auditAdded).toHaveLength(lines + 1);
    expect(run(s, { type: "pro-say", msg: { caseId: id, from: "pro",
      who: "x", text: "   ", on: asOf } })).toBe(s);
    expect(run(s, { type: "pro-quote", quote: { caseId: id,
      kind: "invoice", days: null, fees: { government: fils(0n),
        service: fils(0n), typing: fils(0n) }, total: fils(0n),
      description: "x",
      validUntil: asOf, fileName: "a.pdf", fileSize: "1 kB", who: "x",
      on: asOf } })).toBe(s);
  });

  it("answers a request and undoes it", () => {
    let s = shared();
    const id = caseId(s);
    s = run(s, { type: "pro-ask", ask: { caseId: id,
      kind: "missing-document", detail: "Photograph on white background",
      who: "PRO", on: asOf } });
    const r = s.proRequests[0]!;
    s = run(s, { type: "pro-answer", answer: { requestId: r.id,
      outcome: "declined", by: hrId, role: "hr", on: asOf, note: "No",
      fileName: null } });
    expect(caseViews(d, s)[0]!.requests[0]!.answer!.outcome)
      .toBe("declined");
    s = run(s, { type: "pro-unanswer", requestId: r.id });
    expect(caseViews(d, s)[0]!.requests[0]!.answer).toBeNull();
  });

  it("undoing a share removes the case and what hangs on it", () => {
    let s = shared();
    const id = caseId(s);
    s = run(s, { type: "pro-say", msg: { caseId: id, from: "hr", who: "x",
      text: "Hello", on: asOf } });
    s = run(s, { type: "pro-unshare", caseId: id });
    expect(s.proCases).toEqual([]);
    expect(s.proMessages).toEqual([]);
    expect(activeCaseFor(d, s, visa.id)).toBeUndefined();
  });

  it("keeps the audit trail free of amounts and words typed", () => {
    let s = shared();
    const id = caseId(s);
    s = run(s, { type: "pro-say", msg: { caseId: id, from: "pro",
      who: "x", text: "secret words 1,234.00", on: asOf } });
    s = run(s, { type: "pro-quote", quote: { caseId: id, kind: "quotation",
      days: 5,
      fees: { government: fils(123400n), service: fils(0n),
        typing: fils(0n) }, total: fils(123400n), description: "x",
      validUntil: asOf, fileName: "q.pdf", fileSize: "1 kB", who: "PRO",
      on: asOf } });
    const text = s.auditAdded.map((x) => x.summary).join(" ");
    expect(findMoney(text)).toEqual([]);
    expect(text).not.toContain("secret");
  });
});

describe("it adds nothing to the decisions and the headline", () => {
  it("leaves Waiting for a decision and the pay figures alone", () => {
    let s = shared();
    const id = caseId(s);
    s = run(s, { type: "pro-quote", quote: { caseId: id, kind: "quotation",
      days: 5,
      fees: { government: fils(123400n), service: fils(0n),
        typing: fils(0n) }, total: fils(123400n), description: "x",
      validUntil: asOf, fileName: "q.pdf", fileSize: "1 kB", who: "PRO",
      on: asOf } });
    expect(approvalItems(d, s).length).toBe(approvalItems(d, start).length);
    const h = src.at(s.ibans).headline();
    const h0 = d.headline();
    expect(h.netTotalFils).toBe(h0.netTotalFils);
    expect(h.approvalsPending).toBe(h0.approvalsPending);
  });
});

describe("what the system does for HR", () => {
  const q = (total: bigint, caseId: string, id = "pq-9") => ({ id, caseId,
    kind: "quotation" as const, days: 5, fees: { government: fils(total),
      service: fils(0n), typing: fils(0n) }, total: fils(total),
    description: "Same", validUntil: asOf, fileName: "a.pdf",
    fileSize: "1 kB", who: "PRO", on: asOf });

  it("flags a quotation above the usual range", () => {
    const s = shared();
    const cheap = q(100000n, caseId(s));
    const dear = q(d.pro.range("residence-visa") * 2n, caseId(s));
    expect(quoteFlags(d, s, cheap, "residence-visa")).toEqual([]);
    expect(quoteFlags(d, s, dear, "residence-visa")[0]).toMatch(/Higher/);
  });

  it("flags a duplicate total on the same case", () => {
    let s = shared();
    const id = caseId(s);
    s = { ...s, proQuotes: [q(100000n, id, "pq-1"),
      q(100000n, id, "pq-2")] };
    expect(quoteFlags(d, s, s.proQuotes[1]!, "residence-visa").join(" "))
      .toMatch(/duplicate/);
  });

  it("plans reminders by the deadline and stops once returned", () => {
    const plan = reminderPlan("2026-11-03", "2026-10-31", "seen");
    expect(plan.map((x) => x.on)).toEqual(["2026-10-31", "2026-11-02",
      "2026-11-04"]);
    expect(plan.map((x) => x.state)).toEqual(["due", "scheduled",
      "scheduled"]);
    expect(reminderPlan("2026-11-03", "2026-10-31", "returned")
      .every((x) => x.state === "stopped")).toBe(true);
  });

  it("drafts the reply to a request from the data", () => {
    let s = shared();
    const id = caseId(s);
    const ask = (kind: "missing-document" | "authorisation-letter" |
      "payment-advance", detail: string) => {
      s = run(s, { type: "pro-ask", ask: { caseId: id, kind, detail,
        who: "PRO", on: asOf } });
      return draftReply(d, caseViews(d, s)[0]!, s.proRequests.at(-1)!);
    };
    expect(ask("missing-document", "Passport copy").lean).toBe("sent");
    expect(ask("missing-document", "Medical fitness result").lean)
      .toBe("declined");
    expect(ask("authorisation-letter", "x").fileName).toMatch(/\.pdf$/);
    expect(ask("payment-advance", "x").lean).toBe("declined");
  });

  it("keeps the audit chain whole with the PRO's lines in it", () => {
    let s = shared();
    s = run(s, { type: "pro-seen", caseId: caseId(s), on: asOf });
    s = run(s, { type: "pro-say", msg: { caseId: caseId(s), from: "pro",
      who: "PRO", text: "Hello", on: asOf } });
    const trail = buildReportsSource().auditWith(s.auditAdded);
    expect(trail.verify(null).ok).toBe(true);
    expect(trail.rows.length).toBeGreaterThan(s.auditAdded.length);
  });

  it("orders a case's history by what happened, answers after asks",
    () => {
      let s = shared();
      const id = caseId(s);
      s = run(s, { type: "pro-ask", ask: { caseId: id,
        kind: "authorisation-letter", detail: "x", who: "PRO", on: asOf } });
      s = run(s, { type: "pro-say", msg: { caseId: id, from: "pro",
        who: "PRO", text: "Hello", on: asOf } });
      s = run(s, { type: "pro-answer", answer: { requestId:
        s.proRequests[0]!.id, outcome: "sent", by: hrId, role: "hr",
      on: asOf, note: "n", fileName: "a.pdf" } });
      expect(caseViews(d, s)[0]!.history.map((h) => h.what)).toEqual([
        expect.stringMatching(/^Shared with/),
        "Request: An authorisation letter",
        "HR sent what was asked",
        "PRO wrote a comment"]);
    });

  it("puts a follow-up in HR's bell once it has come due", () => {
    let s = shared();
    expect(proNotes(d, s)).toEqual([]);
    const c = s.proCases[0]!;
    s = { ...s, proCases: [{ ...c, deadline: asOf }] };
    expect(proNotes(d, s).map((n) => n.title)).toContain(
      `Reminder to the PRO: ${c.ref}`);
  });

  it("tells HR in the bell when the PRO acts, and no one else", () => {
    let s = shared();
    const id = caseId(s);
    s = run(s, { type: "pro-say", msg: { caseId: id, from: "pro",
      who: "PRO", text: "Hello", on: asOf } });
    s = run(s, { type: "pro-say", msg: { caseId: id, from: "hr",
      who: "HR", text: "Hi", on: asOf } });
    const notes = proNotes(d, s);
    expect(notes).toHaveLength(1);
    expect(notes[0]!.href).toContain(`/people/papers/pro/${id}`);
    expect(proNotes(d, { ...s, role: "gm" })).toEqual([]);
  });
});
