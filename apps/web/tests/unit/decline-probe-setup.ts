import { fils } from "@payroll/engine";
import { buildDemoSource } from "../../src/demo/data/adapter";
import type { ProCaseDraft } from "../../src/demo/pro-state";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import type { BgCheckAction } from "../../src/talentx/verify/state";
import type { CaseDraft, SickDraft } from "../../src/warnings/state";
import { expiryFeed } from "../../src/people/expiry/model";
import { assignedPro } from "../../src/pro/model";
import { ratedIn } from "../../src/talentx/payprop/source";
import { keyOf, type PayPropAction, type Stamp }
  from "../../src/talentx/payprop/state";

/**
 * The states the decline probes (decline-probes.ts) start from. Each one
 * is built with the module's own actions, so a probe tests the real rule
 * on a real pending item. Nothing here is a seeded decline.
 */

const DEMO = buildDemoSource().at({});
const PEOPLE = DEMO.people.personas();
export const PROBE_DAY = DEMO.people.asOf;
const HR = PEOPLE.hrId;
const GM = PEOPLE.gmId;

const chain = (s: DemoState, ...as: Action[]): DemoState =>
  as.reduce((n, a) => reduce(n, a), s);

/** A PRO case with a quotation attached, not yet decided by HR. */
export function proQuoted(): DemoState {
  const s0: DemoState = { ...INITIAL, role: "hr" };
  const row = expiryFeed(DEMO, s0).find((r) => r.kind === "residence-visa" &&
    r.bucket !== "later")!;
  const seq = s0.nextPro;
  const draft: ProCaseDraft = { seq, token: DEMO.pro.token(row.id, seq),
    ref: DEMO.pro.reference(seq), rowId: row.id,
    pro: assignedPro(DEMO, s0)!, sharedBy: HR, sharedRole: "hr",
    sharedOn: PROBE_DAY, note: "Please renew.",
    deadline: DEMO.pro.deadline(row), urgency: "high",
    requestType: DEMO.pro.requestType(row.kind) };
  const s1 = reduce(s0, { type: "pro-share", draft } as Action);
  const caseId = s1.proCases[0]!.id;
  return reduce(s1, { type: "pro-quote", quote: { caseId, kind: "quotation",
    days: 5, fees: { government: fils(10000n), service: fils(5000n),
      typing: fils(0n) }, total: fils(15000n), description: "Fees",
    validUntil: "2026-11-26", fileName: "q.pdf", fileSize: "1 kB",
    who: "PRO", on: PROBE_DAY } } as Action);
}

/** The quotation, signed off by HR: ready for Finance to decide. */
export function proSignedByHr(): DemoState {
  const s = proQuoted();
  const quoteId = s.proQuotes[0]!.id;
  const signOff = { type: "pro-decide", decision: { quoteId,
    outcome: "signed-off", by: HR, role: "hr", on: PROBE_DAY,
    reason: "" } } as Action;
  return reduce(s, signOff);
}

const PAY_CYCLE = "cyc-2026-mid";
const payStamp = (role: Role): Stamp => ({ by: "emp-001", role,
  on: "2026-10-31" });

/** A pay proposal submitted by HR and waiting for the GM's decision. */
export function payPropWaiting(): { s: DemoState; key: string } {
  const base: DemoState = { ...INITIAL, role: "hr" };
  const who = ratedIn(DEMO, base, PAY_CYCLE)[0]!;
  const key = keyOf(PAY_CYCLE, who.employeeId);
  const prepare: PayPropAction = { type: "payprop-prepare",
    cycleId: PAY_CYCLE, employeeId: who.employeeId, rating: 3,
    basic: who.basic, bp: 200, reason: "", stamp: payStamp("hr") };
  const submit: PayPropAction = { type: "payprop-submit", key,
    stamp: payStamp("hr"), pool: 99_999_999n };
  return { s: chain(base, prepare as Action, submit as Action), key };
}

/** A background check with its result in, not yet decided. */
export function verifyReady(): { s: DemoState; id: string } {
  const st = { by: "emp-001", role: "hr" as const, on: "2026-10-31" };
  const s0: DemoState = { ...INITIAL, role: "hr" };
  const id = `ver-${s0.verifyNext}`;
  const acts: BgCheckAction[] = [
    { type: "verify-open", candidateId: "cand-020", checks: ["identity"],
      st },
    { type: "verify-consent", caseId: id, date: "2026-10-30", note: "Form",
      st },
    { type: "verify-start", caseId: id, st },
    { type: "verify-doc", caseId: id, docId: "identity:0",
      step: "requested", st },
    { type: "verify-doc", caseId: id, docId: "identity:0",
      step: "received", st },
    { type: "verify-doc", caseId: id, docId: "identity:0",
      step: "checked", st },
    { type: "verify-send", caseId: id, st },
    { type: "verify-result", caseId: id, check: "identity", st },
  ];
  return { s: chain(s0, ...acts.map((a) => a as unknown as Action)), id };
}

/** A residency change proposed by HR, waiting for the GM. */
export function residencyPending(): DemoState {
  const on = "2026-11-30T09:30:00";
  const s0: DemoState = { ...INITIAL, role: "hr" };
  const first = reduce(s0, { type: "res-set", value: "uae-hosting",
    note: "", by: "e", on } as Action);
  const proposed = reduce(first, { type: "res-propose", value:
    "client-server", note: "", by: "e", on } as Action);
  // The General manager is the one who declines the proposal.
  return { ...proposed, role: "gm" };
}

/** A warnings suggestion HR can decline (no case on these dates yet). */
export function warnDraft(): { s: DemoState; draft: CaseDraft } {
  const s: DemoState = { ...INITIAL, role: "hr", warnCases: [] };
  return { s, draft: { employeeId: PEOPLE.employeeId, ruleId: "late",
    rung: "caution", nextRung: "warning", ladderEnded: false,
    evidence: ["2026-10-05", "2026-10-13", "2026-10-21"], threshold: 3,
    windowDays: 30, bookedOn: PROBE_DAY, bookedBy: HR,
    letter: { en: "Letter", ar: "Letter" } } };
}

/** A sick-leave case with the employee's statement, awaiting HR's finding. */
export function sickStatement(): { s: DemoState; id: string } {
  const s0: DemoState = { ...INITIAL, role: "hr", warnCases: [] };
  const id = `warn-${s0.warnSeq}`;
  const draft: SickDraft = { employeeId: PEOPLE.employeeId,
    ground: "alcohol-drugs", source: "rec:abs-9",
    days: ["2026-10-05", "2026-10-06", "2026-10-07"],
    authorityReport: true, medicalReport: false, bookedOn: PROBE_DAY,
    bookedBy: HR };
  const opened = reduce(s0, { type: "warn-sick-open", draft } as Action);
  const stated = reduce(opened, { type: "warn-statement", id,
    text: "I was ill", on: PROBE_DAY, by: PEOPLE.employeeId,
    forPerson: false } as Action);
  return { s: stated, id };
}

/** A suspension opened by HR, waiting for the GM's decision. */
export function suspensionOpen(): DemoState {
  const s0: DemoState = { ...INITIAL, role: "hr", suspCases: [],
    suspSeq: 1 };
  const open = { type: "susp-open", draft: { employeeId:
    PEOPLE.employeeId, category: "investigation", start: "2026-10-10",
    review: "2026-10-24", note: "A note.", on: "2026-10-09", by: HR } };
  return reduce(s0, open as Action);
}

/** A contract sent for review, with HR as the first step. */
export function contractSent(): DemoState {
  const s0: DemoState = { ...INITIAL, role: "hr" };
  const fields = { titleEn: "Pest control", titleAr: "", kind: "service",
    ownParty: "Zarqan Demo Bank", counterparty: "Oasis Pest Care LLC",
    ownerId: HR, startOn: "2026-11-01", endOn: "2027-10-31",
    autoRenew: true, renewalOn: "", noticeDays: 30, value: 1_200_000,
    templateId: "tpl-service", clauseIds: ["term", "notices"], note: "" };
  const saved = reduce(s0, { type: "con-save", id: "", fields, by: HR,
    on: PROBE_DAY } as Action);
  return reduce(saved, { type: "con-send", id: "con-11", reviewers: [HR],
    signatory: GM, by: HR, on: PROBE_DAY } as Action);
}

/** A bulk exit run waiting for the General manager, made by HR. */
export function bulkRunWaiting(): DemoState {
  const s0: DemoState = { ...INITIAL, role: "gm" };
  return { ...s0, bulkExit: { ...s0.bulkExit, runs: [{ id: "RS-0001",
    lines: [], made: { by: HR, on: PROBE_DAY }, signed: null,
    declined: null, paid: null }] } };
}

export { GM, HR };
