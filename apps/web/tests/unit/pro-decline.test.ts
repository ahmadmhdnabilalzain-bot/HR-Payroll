import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import type { ProCaseDraft } from "../../src/demo/pro-state";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { expiryFeed } from "../../src/people/expiry/model";
import { assignedPro } from "../../src/pro/model";

/**
 * A PRO decline (a quotation, Finance's decline or a reply to a request)
 * is recorded only with a valid reason (decline-reason.ts). A sign-off
 * carries none. The audit line says a reason was given, never the text.
 */

const src = buildDemoSource();
const d = src.at({});
const start: DemoState = { ...INITIAL, role: "hr" };
const visa = expiryFeed(d, start).find((r) => r.kind === "residence-visa" &&
  r.bucket !== "later")!;
const asOf = d.expiry.asOf;
const hrId = d.people.personas().hrId;
const VALID = "  The fee schedule is above the agreed rate  ";
const REFUSED = ["", "   ", "ab"];

function run(s: DemoState, a: Action): DemoState {
  return reduce(s, a);
}

function draftFor(s: DemoState): ProCaseDraft {
  const seq = s.nextPro;
  return { seq, token: d.pro.token(visa.id, seq), ref: d.pro.reference(seq),
    rowId: visa.id, pro: assignedPro(d, s)!, sharedBy: hrId,
    sharedRole: "hr", sharedOn: asOf, note: "Please renew.",
    deadline: d.pro.deadline(visa), urgency: "high",
    requestType: d.pro.requestType(visa.kind) };
}

/** A case with a quotation attached, ready for HR to decide on. */
function quoted(): DemoState {
  let s = run(start, { type: "pro-share", draft: draftFor(start) });
  const caseId = s.proCases[0]!.id;
  s = run(s, { type: "pro-quote", quote: { caseId, kind: "quotation",
    days: 5, fees: { government: fils(10000n), service: fils(5000n),
      typing: fils(0n) }, total: fils(15000n), description: "Fees",
    validUntil: "2026-11-26", fileName: "q.pdf", fileSize: "1 kB",
    who: "PRO", on: asOf } });
  return s;
}

const quoteId = (s: DemoState): string => s.proQuotes[0]!.id;
const decline = (s: DemoState, reason: string): Action => ({
  type: "pro-decide", decision: { quoteId: quoteId(s), outcome: "declined",
    by: hrId, role: "hr", on: asOf, reason } });

describe("PRO quotation decline needs a reason", () => {
  it("is refused without a valid reason and changes nothing", () => {
    const s = quoted();
    for (const reason of REFUSED) {
      expect(run(s, decline(s, reason))).toBe(s);
    }
  });

  it("is stored with its reason, trimmed", () => {
    const s = quoted();
    const next = run(s, decline(s, VALID));
    const dec = next.proDecisions[quoteId(s)];
    expect(dec?.outcome).toBe("declined");
    expect(dec?.reason).toBe(VALID.trim());
  });

  it("a sign-off carries no reason", () => {
    const s = quoted();
    const next = run(s, { type: "pro-decide", decision: {
      quoteId: quoteId(s), outcome: "signed-off", by: hrId, role: "hr",
      on: asOf, reason: "not wanted" } });
    expect(next.proDecisions[quoteId(s)]?.reason).toBe("");
  });

  it("take back clears the decision and its reason", () => {
    const s = run(quoted(), decline(quoted(), VALID));
    const next = run(s, { type: "pro-undecide", quoteId: quoteId(s) });
    expect(next.proDecisions[quoteId(s)]).toBeUndefined();
  });

  it("the audit line says a reason was given, not the text", () => {
    const s = quoted();
    const entry = auditFor(decline(s, VALID), s, d);
    expect(entry?.summary).toContain("A reason was given.");
    expect(entry?.summary).not.toContain("fee schedule");
  });
});

describe("Finance decline needs a reason", () => {
  it("is refused without a reason, and stored with one", () => {
    let s = quoted();
    s = run(s, { type: "pro-decide", decision: { quoteId: quoteId(s),
      outcome: "signed-off", by: hrId, role: "hr", on: asOf, reason: "" } });
    const fin = (reason: string): Action => ({ type: "pro-fin-decide",
      decision: { quoteId: quoteId(s), outcome: "declined", by: "gm-1",
        role: "gm", on: asOf, reason } });
    for (const reason of REFUSED) expect(run(s, fin(reason))).toBe(s);
    const next = run(s, fin(VALID));
    expect(next.proFinance[quoteId(s)]?.reason).toBe(VALID.trim());
    const entry = auditFor(fin(VALID), s, d);
    expect(entry?.summary).toContain("A reason was given.");
    expect(entry?.summary).not.toContain("fee schedule");
  });
});

describe("PRO request reply decline needs a reason", () => {
  it("is refused without a reason, stored trimmed with one", () => {
    let s = run(start, { type: "pro-share", draft: draftFor(start) });
    const caseId = s.proCases[0]!.id;
    s = run(s, { type: "pro-ask", ask: { caseId,
      kind: "missing-document", detail: "Photograph on white background",
      who: "PRO", on: asOf } });
    const r = s.proRequests[0]!;
    const answer = (reason: string | undefined): Action => ({
      type: "pro-answer", answer: { requestId: r.id, outcome: "declined",
        by: hrId, role: "hr", on: asOf, note: "No", fileName: null,
        ...(reason === undefined ? {} : { reason }) } });
    expect(run(s, answer(undefined))).toBe(s);
    for (const reason of REFUSED) expect(run(s, answer(reason))).toBe(s);
    const next = run(s, answer(VALID));
    expect(next.proAnswers[r.id]?.reason).toBe(VALID.trim());
    const entry = auditFor(answer(VALID), s, d);
    expect(entry?.summary).toContain("A reason was given.");
    expect(entry?.summary).not.toContain("fee schedule");
  });
});
