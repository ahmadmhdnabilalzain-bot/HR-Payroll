import { fils, formatAed, type Fils } from "@payroll/engine";
import type {
  Chain,
  ChainStep,
  SignStepRule,
} from "../demo/data/signing-types";
import type { RecProbation } from "../demo/data/recruiting-types";
import type { DemoData } from "../demo/data/types";
import type { Couple, RecEntry } from "../demo/recruiting-state";
import { hrefOf } from "../demo/route";
import type { MessageKey } from "../i18n/t";
import type { DemoState, Role } from "../demo/state";
import { personFor } from "../demo/time-off";
import { offerNow } from "../people/moves/view";
import { candViews, liveEntries } from "./log";
import { reqViews, type ReqView } from "./reqs";

/**
 * Offers from a template, with the signing chain and the salary band
 * check. Seeded offers keep their status in the old store
 * (`offer:<id>`), so the Offers page and this one never disagree; an
 * offer prepared here is a log entry. The chain comes from the
 * request catalogue's resolver, with the hiring manager as the subject
 * (so the HR manager's own step does not fall to a stand-in nobody can
 * act as). It is the catalogue's resolver with explicit steps, not a
 * new request type: the HR manager always, the General manager above a
 * monthly gross set in the defaults.
 */

export type OfferState = "signing" | "ready" | "sent" | "accepted" |
  "declined" | "stopped";

export const OFFER_WORD: Record<OfferState, string> = {
  signing: "Waiting for sign-off", ready: "Signed off, ready to give",
  sent: "Given, waiting for the answer", accepted: "Accepted",
  declined: "Declined by the candidate", stopped: "Not signed off" };

/** The same words as catalogue keys, for the screens. */
export const OFFER_KEY: Record<OfferState, MessageKey> = {
  signing: "swRecruiting.offerWordSigning",
  ready: "swRecruiting.offerWordReady", sent: "swRecruiting.offerWordSent",
  accepted: "swRecruiting.offerWordAccepted",
  declined: "swRecruiting.offerWordDeclined",
  stopped: "swRecruiting.offerWordStopped" };

export interface OfferMark { order: number; verdict: "signed" |
  "returned" | "declined"; name: string; comment: string; on: string }

export interface BandCheck {
  min: Fils;
  max: Fils;
  /** The offer's basic is inside the grade's band. */
  ok: boolean;
  text: string;
}

export interface OfferView {
  id: string;
  seeded: boolean;
  number: string;
  candidateId: string;
  candidateName: string;
  reqKey: string;
  jobKey: string;
  title: string;
  departmentText: string;
  grade: number;
  steps: number;
  basic: Fils;
  parts: { label: string; monthly: Fils }[];
  gross: Fils;
  startIso: string;
  probationMonths: number;
  noticeDays: number;
  state: OfferState;
  chain: Chain;
  signed: number;
  next: ChainStep | null;
  marks: OfferMark[];
  sentOn: string | null;
  answeredOn: string | null;
  answerReason: string;
  validUntil: string | null;
  band: BandCheck;
  probation: RecProbation;
  handoff: HandoffView | null;
  preparedOn: string;
}

export interface HandoffItem { key: string; label: string;
  ownerText: string; dueIso: string; done: boolean }

export interface HandoffView {
  offerId: string;
  on: string;
  by: string;
  items: HandoffItem[];
  /** The employee record draft: nothing here is on the staff list. */
  draft: { name: string; title: string; departmentText: string;
    grade: number; basic: Fils; gross: Fils; startIso: string;
    probationMonths: number; probationEndIso: string | null;
    noticeDeadlineIso: string | null; managerId: string };
  /** The seeded joiner checklist this offer already has, if any. */
  existing: string | null;
}

export const offerSteps = (gmAbove: Fils): SignStepRule[] => [
  { role: "hr", turnaroundDays: 1, onlyAbove: null },
  { role: "gm", turnaroundDays: 1, onlyAbove: gmAbove }];

/** The basic against the grade's band (a basic outside it is blocked). */
export function bandCheck(d: DemoData, grade: number, basic: Fils)
  : BandCheck {
  const b = d.hiring.band(grade);
  const ok = basic >= b.min && basic <= b.max;
  const range = `${formatAed(b.min)} to ${formatAed(b.max)}`;
  return { min: b.min, max: b.max, ok, text: ok
    ? `Basic ${formatAed(basic)} is inside the grade ${grade} band ` +
      `(${range}).` : `Basic ${formatAed(basic)} is outside the grade ` +
      `${grade} band (${range}). It cannot be given.` };
}

/** The step above the band foot that first meets what was asked. */
export function suggestSteps(d: DemoData, grade: number,
  asked: Fils): number {
  for (let n = 0; n <= d.hiring.maxSteps; n += 1) {
    if (d.hiring.cost(grade, n, d.hiring.asOf).basic >= asked) return n;
  }
  return d.hiring.maxSteps;
}

export const offerHref = (id: string): string =>
  hrefOf("people", "recruiting", "offers", id);

const HANDOFF: readonly [string, string, string, number][] = [
  ["contract", "Employment contract prepared and signed", "HR", -10],
  ["medical", "Medical fitness test booked", "HR", -7],
  ["system-access", "Laptop and system access ready", "IT", -1],
  ["passport-copies", "Passport and photo copies collected", "HR", 0],
  ["induction", "Induction with the line manager", "Line manager", 4],
  ["bank-details", "Bank account details for the salary file",
    "Finance", 7],
  ["residence-id", "Residence visa and Emirates ID application", "HR",
    14],
  ["policies", "Staff policies read and acknowledged", "The joiner", 14],
  ["check-in", "30-day check-in with the line manager",
    "Line manager", 30]];

function handoffOf(d: DemoData, live: readonly RecEntry[], o: {
  id: string; candidateName: string; title: string; departmentText: string;
  grade: number; basic: Fils; gross: Fils; startIso: string;
  probationMonths: number; managerId: string; existing: string | null;
}): HandoffView | null {
  const made = live.filter((e) => e.op.kind === "handoff" &&
    e.op.offerId === o.id).at(-1);
  if (made === undefined) return null;
  const prob = d.recruiting.probation(o.startIso, o.probationMonths);
  return { offerId: o.id, on: made.on, by: made.by, existing: o.existing,
    items: HANDOFF.map(([key, label, ownerText, off]) => {
      const t = live.filter((e) => e.op.kind === "handoff-check" &&
        e.op.offerId === o.id && e.op.item === key).at(-1);
      return { key, label, ownerText, dueIso: d.hiring.addDays(
        o.startIso, off), done: t !== undefined && t.op.kind ===
        "handoff-check" && t.op.done };
    }),
    draft: { name: o.candidateName, title: o.title,
      departmentText: o.departmentText, grade: o.grade, basic: o.basic,
      gross: o.gross, startIso: o.startIso,
      probationMonths: o.probationMonths, probationEndIso: prob.endIso,
      noticeDeadlineIso: prob.noticeDeadlineIso, managerId: o.managerId } };
}

const numberOf = (n: number): string =>
  `OL-2026-${String(n).padStart(4, "0")}`;

export function offerViews(d: DemoData, s: DemoState): OfferView[] {
  const live = liveEntries(s);
  const reqs = reqViews(d, s);
  const cands = candViews(d, s);
  const gmAbove = d.recruiting.defaults.gmAboveGross;
  const reqOf = (key: string): ReqView | undefined =>
    reqs.find((r) => r.key === key);
  const chainOf = (r: ReqView, gross: Fils): Chain =>
    d.signing.chain("hiring", r.hiringManagerId, offerSteps(gmAbove),
      gross);
  const marksOf = (id: string): OfferMark[] => live.flatMap(
    (e): OfferMark[] => e.op.kind === "offer-sign" && e.op.offerId === id
      ? [{ order: e.op.order, verdict: e.op.verdict, name: e.op.name,
        comment: e.op.comment, on: e.on }] : []);
  const out: OfferView[] = [];
  d.moves.offers().forEach((o) => {
    const r = reqOf(o.requisitionId);
    if (r === undefined) return;
    const status = offerNow(o, s);
    const chain = chainOf(r, o.gross);
    const total = chain.steps.length;
    const signed = status === "draft" ? 0 : status === "waiting"
      ? Math.min(1, Math.max(0, total - 1)) : total;
    const sent = live.filter((e) => e.op.kind === "offer-send" &&
      e.op.offerId === o.id).at(-1);
    const ans = live.filter((e) => e.op.kind === "offer-answer" &&
      e.op.offerId === o.id).at(-1);
    const state: OfferState = status === "draft" || status === "waiting"
      ? "signing" : status as OfferState;
    const joiner = d.moves.joiners().find((j) =>
      j.candidateId === o.candidateId);
    const startIso = o.joiningDate.iso;
    out.push({ id: o.id, seeded: true, number: o.number,
      candidateId: o.candidateId, candidateName: o.candidateName,
      reqKey: r.key, jobKey: o.jobKey, title: o.title,
      departmentText: r.departmentText, grade: o.grade,
      steps: Number((o.basic - d.hiring.band(o.grade).min) / 25000n),
      basic: o.basic, parts: [{ label: "Basic salary", monthly: o.basic },
        ...o.allowances.map((a) => ({ label: a.code === "conveyance"
          ? "Transport allowance" : `${a.code[0]!.toUpperCase()}` +
          `${a.code.slice(1)} allowance`, monthly: a.monthly }))],
      gross: o.gross, startIso, probationMonths: o.probationMonths,
      noticeDays: d.recruiting.defaults.noticeDays, state, chain, signed,
      next: state === "signing" ? chain.steps[signed] ?? null : null,
      marks: marksOf(o.id), sentOn: sent?.on ?? o.sentOn?.iso ?? null,
      answeredOn: ans?.on ?? o.respondedOn?.iso ?? null,
      answerReason: ans !== undefined && ans.op.kind === "offer-answer"
        ? ans.op.reason : "", validUntil: o.validUntil?.iso ?? null,
      band: bandCheck(d, o.grade, o.basic),
      probation: d.recruiting.probation(startIso, o.probationMonths),
      handoff: handoffOf(d, live, { id: o.id, candidateName:
        o.candidateName, title: o.title, departmentText: r.departmentText,
        grade: o.grade, basic: o.basic, gross: o.gross, startIso,
        probationMonths: o.probationMonths, managerId:
        r.hiringManagerId, existing: joiner?.id ?? null }),
      preparedOn: o.preparedOn.iso });
  });
  for (const e of live) {
    if (e.op.kind !== "offer-new") continue;
    const op = e.op;
    const id = `roffer-${e.seq}`;
    const cand = cands.find((c) => c.id === op.candId);
    const r = cand === undefined ? undefined : reqOf(cand.requisitionId);
    if (cand === undefined || r === undefined) continue;
    const cost = d.hiring.cost(op.grade, op.steps, op.startIso);
    const chain = chainOf(r, cost.monthly);
    const marks = marksOf(id);
    let signed = 0;
    let stopped = false;
    for (const m of marks) {
      if (m.verdict === "signed") signed += 1;
      else if (m.verdict === "returned") signed = 0;
      else stopped = true;
    }
    const sent = live.filter((x) => x.op.kind === "offer-send" &&
      x.op.offerId === id).at(-1);
    const ans = live.filter((x) => x.op.kind === "offer-answer" &&
      x.op.offerId === id).at(-1);
    const state: OfferState = ans !== undefined && ans.op.kind ===
      "offer-answer" ? ans.op.answer : sent !== undefined ? "sent"
      : stopped ? "stopped" : signed >= chain.steps.length ? "ready"
        : "signing";
    out.push({ id, seeded: false, number: numberOf(100 + e.seq),
      candidateId: cand.id, candidateName: cand.name, reqKey: r.key,
      jobKey: r.jobKey, title: r.title, departmentText: r.departmentText,
      grade: op.grade, steps: op.steps, basic: op.basic,
      parts: cost.parts.map((p) => ({ label: p.label,
        monthly: p.monthly })), gross: cost.monthly,
      startIso: op.startIso, probationMonths: op.probationMonths,
      noticeDays: op.noticeDays, state, chain, signed,
      next: state === "signing" ? chain.steps[signed] ?? null : null,
      marks, sentOn: sent?.on ?? null, answeredOn: ans?.on ?? null,
      answerReason: ans !== undefined && ans.op.kind === "offer-answer"
        ? ans.op.reason : "", validUntil: sent === undefined ? null
        : d.hiring.addDays(sent.on, d.recruiting.defaults
          .offerValidDays), band: bandCheck(d, op.grade, op.basic),
      probation: d.recruiting.probation(op.startIso, op.probationMonths),
      handoff: handoffOf(d, live, { id, candidateName: cand.name,
        title: r.title, departmentText: r.departmentText,
        grade: op.grade, basic: op.basic, gross: cost.monthly,
        startIso: op.startIso, probationMonths: op.probationMonths,
        managerId: r.hiringManagerId, existing: null }),
      preparedOn: e.on });
  }
  return out;
}

export const offerOf = (d: DemoData, s: DemoState, id: string)
  : OfferView | null => offerViews(d, s).find((o) => o.id === id) ?? null;

/** Can the viewer's role sign the step that waits? */
export function mayMark(d: DemoData, role: Role, step: ChainStep | null)
  : boolean {
  return step !== null && personFor(d, role) === step.personId;
}

/** The old store's entry for a seeded offer, with what to undo to. */
export function offerCouple(s: Pick<DemoState, "moveSteps">, id: string,
  to: string, from: string, by: string, role: Role, on: string): Couple {
  const key = `offer:${id}`;
  return { key, set: { value: to, from, by, role, on },
    before: s.moveSteps[key] ?? null };
}

/** The letter, as lines: the employer's template filled from the offer. */
export function letterLines(d: DemoData, o: OfferView): string[] {
  const money = (f: Fils): string => formatAed(fils(f));
  const prob = o.probation.endIso === null ? "" : ` The probation period ` +
    `would end on ${d.hiring.dateText(o.probation.endIso)}.`;
  return [d.companyName.en, `Offer of employment ${o.number}`, "",
    `Dear ${o.candidateName},`, "",
    `We are pleased to offer you the position of ${o.title} in ` +
      `${o.departmentText}, grade ${o.grade}, starting on ` +
      `${d.hiring.dateText(o.startIso)}.`,
    ...o.parts.map((p) => `${p.label}: ${money(p.monthly)} a month`),
    `Total monthly pay: ${money(o.gross)}`,
    `Probation: up to ${o.probationMonths} months.${prob}`,
    `Notice period: ${o.noticeDays} days.`, "",
    "The terms of the contract of employment apply. This letter was " +
      "prepared in the app. It has not been sent from the app."];
}
