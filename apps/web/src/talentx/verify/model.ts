import { cleanReason, isDeclineReason } from "../../demo/decline-reason";
import type { Role } from "../../demo/state";
import type { Pair } from "../switch/words";

/**
 * Background verification as a case record per candidate. The client's
 * own checklist: it records what HR asked for, what came back and who
 * decided. It states no rule of any regulator and no authority has
 * accepted anything here. The one provider is the labelled Demo
 * provider: no live call is made.
 */
export const PROVIDER_LABEL = "Demo provider";
export const DEFAULT_RETENTION = 24;

export type StatusId = "open" | "waiting" | "provider" | "results" |
  "cleared" | "flagged" | "closed";
export const STATUS_IDS: readonly StatusId[] = ["open", "waiting",
  "provider", "results", "cleared", "flagged", "closed"];

export interface VerifyStamp { by: string; role: Role; on: string }

export interface CheckType { id: string; label: Pair; docs: Pair[];
  custom: boolean; on: boolean }

const t = (id: string, en: string, ar: string, docs: Pair[]): CheckType =>
  ({ id, label: { en, ar }, docs, custom: false, on: true });
const d = (en: string, ar: string): Pair => ({ en, ar });

export const BUILTIN_TYPES: readonly CheckType[] = [
  t("identity", "Identity document check", "فحص وثيقة الهوية",
    [d("Identity document copy", "نسخة وثيقة الهوية")]),
  t("employment", "Employment history", "سجل التوظيف",
    [d("Previous employer letters", "خطابات أصحاب العمل السابقين")]),
  t("education", "Education certificate", "الشهادة الدراسية",
    [d("Education certificate copy", "نسخة الشهادة الدراسية")]),
  t("criminal", "Criminal-record clearance (the client's own checklist " +
    "item)", "شهادة خلو السوابق (بند في قائمة الجهة نفسها)",
  [d("Clearance document supplied by the candidate",
    "وثيقة خلو سوابق يقدمها المرشح")]),
  t("reference", "Reference check", "التحقق من المرجعين",
    [d("Two referee contacts", "بيانات اتصال مرجعين")]),
];

export interface DemoResult { outcome: "clear" | "attention"; code: number }

/** The Demo provider's answer: a pure function of case and check. */
export function demoResult(caseId: string, check: string): DemoResult {
  let h = 2166136261;
  for (const ch of `${caseId}:${check}`) {
    h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  }
  const code = h % 10;
  return { outcome: code < 2 ? "attention" : "clear", code };
}

export interface DocRow { id: string; type: string; label: Pair;
  requested: VerifyStamp | null; received: VerifyStamp | null;
  checked: VerifyStamp | null }
export interface CheckRun { type: string; result: DemoResult | null;
  resultBy: VerifyStamp | null }
export interface Decision extends VerifyStamp { verdict: "cleared" | "held";
  reason: string }
/** A sign-off; a decline carries its reason, a sign-off none. */
export interface Signoff extends VerifyStamp { verdict: "signed" | "declined";
  reason: string }

export interface VerifyCase {
  id: string;
  candidateId: string;
  opened: VerifyStamp;
  checks: CheckRun[];
  docs: DocRow[];
  consent: (VerifyStamp & { date: string; note: string }) | null;
  started: VerifyStamp | null;
  sent: VerifyStamp | null;
  decision: Decision | null;
  signoff: Signoff | null;
  closed: VerifyStamp | null;
}

export interface VerifySettingsData { retentionMonths: number;
  types: CheckType[] }

export type Op =
  | { k: "open"; candidateId: string; checks: string[] }
  | { k: "consent"; date: string; note: string }
  | { k: "start" }
  | { k: "doc"; docId: string; step: "requested" | "received" | "checked" }
  | { k: "send" }
  | { k: "result"; check: string }
  | { k: "decide"; verdict: "cleared" | "held"; reason: string }
  | { k: "signoff"; verdict: "signed" | "declined"; reason: string }
  | { k: "close" }
  | { k: "retention"; months: number }
  | { k: "type-on"; id: string; on: boolean }
  | { k: "type-add"; id: string; name: string }
  | { k: "undo"; of: number };

export interface VerifyEvent { seq: number; caseId: string; by: string;
  role: Role; on: string; op: Op }

export interface Fold { cases: VerifyCase[]; settings: VerifySettingsData }

export const FOLD0: Fold = { cases: [], settings: {
  retentionMonths: DEFAULT_RETENTION, types: [...BUILTIN_TYPES] } };

/** The decision that still stands: a declined hold is no decision. */
export const standing = (c: VerifyCase): Decision | null =>
  c.decision !== null && c.decision.verdict === "held" &&
  c.signoff?.verdict === "declined" ? null : c.decision;

export const allReceived = (c: VerifyCase): boolean =>
  c.docs.every((x) => x.received !== null);
export const allResults = (c: VerifyCase): boolean =>
  c.checks.every((x) => x.result !== null);

export function statusOf(c: VerifyCase): StatusId {
  if (c.closed !== null) return "closed";
  const dec = standing(c);
  if (dec?.verdict === "held") return "flagged";
  if (dec?.verdict === "cleared") return "cleared";
  if (c.sent !== null) return allResults(c) ? "results" : "provider";
  if (c.started !== null && !allReceived(c)) return "waiting";
  return "open";
}

/** Cleared for the hiring manager's chip: nothing more is ever shown. */
export const isCleared = (c: VerifyCase): boolean =>
  standing(c)?.verdict === "cleared";

/** Days in a month of a year (month 1 to 12), without a Date. */
export function daysIn(year: number, month: number): number {
  if (month === 2) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
      ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** A real calendar date written YYYY-MM-DD. */
export function isRealDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const y = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7));
  const d = Number(iso.slice(8, 10));
  return m >= 1 && m <= 12 && d >= 1 && d <= daysIn(y, m);
}

export function addMonths(iso: string, months: number): string {
  const m = Number(iso.slice(5, 7)) - 1 + months;
  const year = Number(iso.slice(0, 4)) + Math.floor(m / 12);
  const month = (m % 12) + 1;
  const day = Math.min(Number(iso.slice(8, 10)), daysIn(year, month));
  return `${year}-${String(month).padStart(2, "0")}-` +
    String(day).padStart(2, "0");
}

const put = (f: Fold, id: string, fn: (c: VerifyCase) => VerifyCase): Fold =>
  ({ ...f, cases: f.cases.map((c) => c.id === id ? fn(c) : c) });

const stamp = (e: VerifyEvent): VerifyStamp => ({ by: e.by, role: e.role,
  on: e.on });

/** One step. Null when the step is not allowed (the reducer refuses). */
export function applyEvent(f: Fold, e: VerifyEvent): Fold | null {
  const o = e.op;
  const c = f.cases.find((x) => x.id === e.caseId);
  const hr = e.role === "hr";
  if (o.k === "retention") {
    return !hr || !Number.isInteger(o.months) || o.months < 1 ||
      o.months > 120 || o.months === f.settings.retentionMonths ? null
      : { ...f, settings: { ...f.settings, retentionMonths: o.months } };
  }
  if (o.k === "type-on") {
    const ty = f.settings.types.find((x) => x.id === o.id);
    return !hr || ty === undefined || ty.on === o.on ? null
      : { ...f, settings: { ...f.settings, types: f.settings.types.map(
        (x) => x.id === o.id ? { ...x, on: o.on } : x) } };
  }
  if (o.k === "type-add") {
    const name = o.name.trim();
    if (!hr || name.length < 2 || name.length > 60 ||
      f.settings.types.some((x) => x.id === o.id)) return null;
    const ty: CheckType = { id: o.id, label: { en: name, ar: name },
      docs: [{ en: `Document for ${name}`, ar: `مستند لـ ${name}` }],
      custom: true, on: true };
    return { ...f, settings: { ...f.settings,
      types: [...f.settings.types, ty] } };
  }
  if (o.k === "open") {
    const types = [...new Set(o.checks)].map((id) =>
      f.settings.types.find((x) => x.id === id));
    if (!hr || types.length === 0 || types.some((x) => x === undefined ||
      !x.on) || f.cases.some((x) => x.candidateId === o.candidateId &&
      x.closed === null)) return null;
    const ts = types as CheckType[];
    return { ...f, cases: [...f.cases, { id: e.caseId,
      candidateId: o.candidateId, opened: stamp(e),
      checks: ts.map((x) => ({ type: x.id, result: null, resultBy: null })),
      docs: ts.flatMap((x) => x.docs.map((l, i): DocRow => ({
        id: `${x.id}:${i}`, type: x.id, label: l, requested: null,
        received: null, checked: null }))),
      consent: null, started: null, sent: null, decision: null,
      signoff: null, closed: null }] };
  }
  if (c === undefined || c.closed !== null && o.k !== "signoff") return null;
  if (o.k === "signoff") {
    const declined = o.verdict === "declined";
    return e.role !== "gm" || c.closed !== null || c.signoff !== null ||
      c.decision?.verdict !== "held" ||
      (declined && !isDeclineReason(o.reason)) ? null
      : put(f, c.id, (x) => ({ ...x, signoff: { ...stamp(e),
        verdict: o.verdict, reason: declined ? cleanReason(o.reason) : "" } }));
  }
  if (!hr) return null;
  switch (o.k) {
    case "consent":
      return c.consent !== null || o.note.trim() === "" ||
        !isRealDate(o.date) ? null
        : put(f, c.id, (x) => ({ ...x, consent: { ...stamp(e),
          date: o.date, note: o.note.trim() } }));
    case "start":
      return c.consent === null || c.started !== null ? null
        : put(f, c.id, (x) => ({ ...x, started: stamp(e) }));
    case "doc": {
      const doc = c.docs.find((x) => x.id === o.docId);
      if (doc === undefined || c.started === null || c.sent !== null) {
        return null;
      }
      const ok = o.step === "requested" ? doc.requested === null
        : o.step === "received" ? doc.requested !== null &&
          doc.received === null
          : doc.received !== null && doc.checked === null;
      return !ok ? null : put(f, c.id, (x) => ({ ...x, docs: x.docs.map(
        (r) => r.id === o.docId ? { ...r, [o.step]: stamp(e) } : r) }));
    }
    case "send":
      return c.started === null || c.sent !== null || !allReceived(c) ? null
        : put(f, c.id, (x) => ({ ...x, sent: stamp(e) }));
    case "result": {
      const run = c.checks.find((x) => x.type === o.check);
      return c.sent === null || run === undefined || run.result !== null
        ? null : put(f, c.id, (x) => ({ ...x, checks: x.checks.map((r) =>
          r.type === o.check ? { ...r, result: demoResult(c.id, r.type),
            resultBy: stamp(e) } : r) }));
    }
    case "decide": {
      // A hold always needs a valid reason; a cleared needs one when a
      // result needs attention.
      const needsWhy = c.checks.some((r) =>
        r.result?.outcome === "attention");
      const refused = o.verdict === "held" ? !isDeclineReason(o.reason)
        : needsWhy && o.reason.trim() === "";
      return c.sent === null || !allResults(c) || standing(c) !== null ||
        refused ? null
        : put(f, c.id, (x) => ({ ...x, signoff: null, decision: {
          ...stamp(e), verdict: o.verdict, reason: o.reason.trim() } }));
    }
    case "close": {
      const dec = standing(c);
      return dec === null || (dec.verdict === "held" &&
        c.signoff?.verdict !== "signed") ? null
        : put(f, c.id, (x) => ({ ...x, closed: stamp(e) }));
    }
    default: return null;
  }
}

/** Events still in force: not an undo and not taken back. */
export function liveOf(events: readonly VerifyEvent[]): VerifyEvent[] {
  const gone = new Set(events.flatMap((e) => e.op.k === "undo"
    ? [e.op.of] : []));
  return events.filter((e) => e.op.k !== "undo" && !gone.has(e.seq));
}

/** Fold the live events in order; a step that is not allowed is
 * skipped and counted. */
export function foldEvents(events: readonly VerifyEvent[])
  : { fold: Fold; skipped: number } {
  let fold = FOLD0;
  let skipped = 0;
  for (const e of liveOf(events)) {
    const next = applyEvent(fold, e);
    if (next === null) skipped += 1;
    else fold = next;
  }
  return { fold, skipped };
}

/** The type's label for a check, falling back to its id. */
export const typeOf = (s: VerifySettingsData, id: string)
  : CheckType | undefined =>
  s.types.find((x) => x.id === id);

export interface ExplainRow { key: string; vars: Record<string,
  string | number>; drives: boolean }

/** Why the case has its status: the items that drive it. */
export function explainStatus(c: VerifyCase): { status: StatusId;
  rows: ExplainRow[] } {
  const status = statusOf(c);
  const n = (x: number): number => x;
  const got = c.docs.filter((x) => x.received !== null).length;
  const res = c.checks.filter((x) => x.result !== null).length;
  const dec = standing(c);
  const on = (...s: StatusId[]): boolean => s.includes(status);
  return { status, rows: [
    { key: `ex.consent.${c.consent === null ? "no" : "yes"}`, vars: {},
      drives: on("open") && c.consent === null },
    { key: "ex.docs", vars: { got: n(got), all: c.docs.length },
      drives: on("waiting", "open") },
    { key: `ex.sent.${c.sent === null ? "no" : "yes"}`, vars: {},
      drives: on("provider") },
    { key: "ex.results", vars: { got: n(res), all: c.checks.length },
      drives: on("provider", "results") },
    { key: `ex.decision.${dec === null ? "none" : dec.verdict}`, vars: {},
      drives: on("cleared", "flagged", "results") },
    { key: `ex.signoff.${c.signoff === null ? "none" : c.signoff.verdict}`,
      vars: {}, drives: on("flagged") },
    { key: `ex.closed.${c.closed === null ? "no" : "yes"}`, vars: {},
      drives: on("closed") },
  ] };
}
