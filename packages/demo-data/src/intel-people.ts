import { addDays, daysBetween } from "@payroll/engine";
import { isWorkingDay, SETTLEMENT_DUE_DAYS } from "./calendar";

/**
 * Intelligence for people and culture: the rules, as pure functions
 * (spec docs/specs/2026-11-29-intel-people-culture.md). FICTIONAL
 * demo data lives in intel-people-seed.ts. Nothing here names a client
 * and nothing here says a feature or a client is compliant or lawful.
 *
 * Sources used (docs/research/2026-11-29-uae-intelligence-rules.md,
 * 15.4, and docs/legal/2026-11-29-quote-verification.md rows 2.08,
 * 2.12, 2.13): CBUAE Fit and Proper Regulation C 4/2024, Art 4.11, 10.4
 * and 10.5. PDPL (docs/research/2026-11-26-pdpl-primary.md): Art 1, 5, 6,
 * 13, 18, 21.
 */

/* ---------------------------------------------------------------- *
 * Small groups (rule R6): never fewer than 5, never recoverable
 * ---------------------------------------------------------------- */

export const MIN_GROUP = 5;

/** The tenant's setting can raise the minimum, never lower it. */
export const minGroupOf = (setting: number): number =>
  Number.isFinite(setting) ? Math.max(MIN_GROUP, Math.floor(setting))
    : MIN_GROUP;

export const showGroup = (n: number, min: number = MIN_GROUP): boolean =>
  n >= minGroupOf(min);

export interface GroupRow { key: string; n: number }
export interface GroupShown extends GroupRow {
  hidden: boolean;
  /** "small": under the minimum. "secondary": hidden so a total cannot
   * give a small group away. */
  why: "small" | "secondary" | null;
}

/**
 * Which rows of a table may show. With a total shown beside the rows,
 * one hidden row would be the total less the others, so the smallest
 * shown row is hidden too (secondary suppression).
 */
export function suppressRows(rows: readonly GroupRow[], min: number,
  totalShown: boolean): GroupShown[] {
  const out: GroupShown[] = rows.map((r) => ({ ...r,
    hidden: !showGroup(r.n, min), why: showGroup(r.n, min) ? null : "small" }));
  const small = out.filter((r) => r.hidden).length;
  if (totalShown && small === 1) {
    const shown = out.filter((r) => !r.hidden);
    const next = shown.reduce<GroupShown | null>((a, r) =>
      a === null || r.n < a.n ? r : a, null);
    if (next !== null) { next.hidden = true; next.why = "secondary"; }
  }
  return out;
}

/* ---------------------------------------------------------------- *
 * Business days (Art 10.4 counts business days from receipt)
 * ---------------------------------------------------------------- */

/**
 * The date n business days after `from` (the day itself is day 0). A
 * business day is a working day of the demo calendar (Saturday and
 * Sunday are the weekend) that is not in `off` (public holidays).
 */
export function addBusinessDays(from: string, n: number,
  off: readonly string[] = []): string {
  const skip = new Set(off);
  let d = from;
  let left = n;
  while (left > 0) {
    d = addDays(d, 1);
    if (isWorkingDay(d) && !skip.has(d)) left -= 1;
  }
  return d;
}

/* ---------------------------------------------------------------- *
 * Idea 1: regulated roles in the exit flow
 * ---------------------------------------------------------------- */

export type RegulatedClass = "authorised-individual" |
  "material-risk-taker" | "none";

export type EndKind = "resignation" | "termination";

export interface NonObjection { reference: string; on: string }
export interface Notified { reference: string; on: string; proofFile: string }

export interface InterviewTemplateQ { id: string; label: string }

/** The template for the documented exit interview (Art 10.5). */
export const REGULATED_INTERVIEW: readonly InterviewTemplateQ[] = [
  { id: "reason", label: "Why are you leaving?" },
  { id: "conduct", label: "Is there anything about conduct, pressure or " +
    "controls here that the company should know?" },
  { id: "handover", label: "Is the handover of open matters complete?" },
  { id: "advice", label: "What would you change about the role?" },
  { id: "return", label: "Would you work here again?" },
];

export interface InterviewRecord {
  heldOn: string;
  heldBy: string;
  answers: Readonly<Record<string, string>>;
  /** The stored file, by name (the demo keeps no bytes). */
  fileName: string;
}

export interface ExitRecord {
  employeeId: string;
  regulated: RegulatedClass;
  endKind: EndKind;
  /** The day the resignation notice reached the company. */
  noticeReceivedOn: string | null;
  /** The planned or agreed last working day. */
  lastDay: string | null;
  nonObjection: NonObjection | null;
  notified: Notified | null;
  interview: InterviewRecord | null;
}

export type StepState = "done" | "open" | "overdue" | "not-needed";

export interface RegStep {
  id: "non-objection" | "notify" | "interview";
  title: string;
  /** The text read, in a sentence (never "compliant"). */
  basis: string;
  due: string | null;
  state: StepState;
  detail: string;
}

export const INTERVIEW_COMPLETE = (r: InterviewRecord | null): boolean =>
  r !== null && r.heldOn !== "" && REGULATED_INTERVIEW.every((q) =>
    (r.answers[q.id] ?? "").trim().length > 0);

/**
 * The regulated steps of one ending, as we read the text: Art 4.11
 * (non-objection before terminating an Authorised Individual), Art 10.4
 * (notify within five business days of receiving a resignation), Art
 * 10.5 (a documented exit interview after a resignation). A person who
 * is not flagged has none (an empty list, so no empty tile).
 */
export function regulatedSteps(r: ExitRecord, today: string,
  off: readonly string[] = []): RegStep[] {
  if (r.regulated === "none") return [];
  const ai = r.regulated === "authorised-individual";
  const resigned = r.endKind === "resignation";
  const steps: RegStep[] = [];
  const nonObj = ai && !resigned;
  steps.push({ id: "non-objection", title: "Central Bank non-objection",
    basis: "Fit and Proper Regulation C 4/2024, Art 4.11: the company " +
      "must obtain the non-objection of the Central Bank before the " +
      "termination, dismissal or removal of an Authorised Individual.",
    due: null,
    state: !nonObj ? "not-needed" : r.nonObjection !== null ? "done"
      : "open",
    detail: !nonObj ? (ai ? "Not needed here: this is a resignation. " +
      "Art 4.11 is about termination, dismissal or removal."
      : "Art 4.11 names Authorised Individuals; this person is flagged " +
        "as a material risk taker.")
      : r.nonObjection !== null ? `Recorded: ${r.nonObjection.reference}, ` +
        `${r.nonObjection.on}.` : "Record the reference before the last " +
        "day can be confirmed." });
  const due = resigned && r.noticeReceivedOn !== null
    ? addBusinessDays(r.noticeReceivedOn, 5, off) : null;
  const late = due !== null && r.notified === null && today > due;
  steps.push({ id: "notify", title: "Tell the Central Bank of the resignation",
    basis: "Art 10.4: notify the Central Bank immediately, but no later " +
      "than five business days of receiving the resignation notice.",
    due, state: !resigned ? "not-needed" : r.notified !== null ? "done"
      : late ? "overdue" : "open",
    detail: !resigned ? "Not needed: no resignation." : r.notified !== null
      ? `Notified on ${r.notified.on}, reference ${r.notified.reference}.`
      : due === null ? "Record the day the notice was received."
        : `Due ${due}${late ? ` (${daysBetween(due, today)} days ago)`
          : ""}.` });
  const ivDone = INTERVIEW_COMPLETE(r.interview);
  steps.push({ id: "interview", title: "Documented exit interview",
    basis: "Art 10.5: the company must hold an exit interview with an " +
      "Authorised Person who has resigned, documented and available to " +
      "the Central Bank on request. 'Authorised Person' is not defined in " +
      "the Regulation; we apply it to Authorised Individuals and material " +
      "risk takers.",
    due: resigned && r.lastDay !== null ? r.lastDay : null,
    state: !resigned ? "not-needed" : ivDone ? "done" : "open",
    detail: !resigned ? "Not needed: no resignation." : ivDone
      ? `Held on ${r.interview!.heldOn}; record ${r.interview!.fileName}.`
      : "Complete every question of the template and the date it was held." });
  return steps;
}

/** The last working day may be confirmed as final (spec rule B). */
export function mayConfirmLastDay(r: ExitRecord): boolean {
  if (r.regulated !== "authorised-individual" || r.endKind !== "termination") {
    return true;
  }
  return r.nonObjection !== null;
}

/* Clearance beside the settlement date (never holding it, LEDGER 24l) */

export interface ClearanceInput {
  checklistOpen: readonly string[];
  equipmentHeld: number;
  accessOpen: readonly string[];
  knowledgeOpen: boolean;
  regulatedOpen: readonly string[];
}

export interface Clearance {
  open: string[];
  outstanding: boolean;
  text: string;
}

export function clearanceOf(i: ClearanceInput): Clearance {
  const open = [...i.checklistOpen,
    ...(i.equipmentHeld > 0 ? [`${i.equipmentHeld} item${i.equipmentHeld === 1
      ? "" : "s"} of equipment not returned`] : []),
    ...i.accessOpen.map((a) => `Access to close: ${a}`),
    ...(i.knowledgeOpen ? ["Knowledge capture not finished"] : []),
    ...i.regulatedOpen];
  return { open, outstanding: open.length > 0,
    text: open.length === 0 ? "Clearance complete."
      : `${open.length} open item${open.length === 1 ? "" : "s"}.` };
}

export interface SettlementBeside {
  total: string;
  dueOn: string;
  dueInDays: number;
  /** Always false: nothing here holds or delays the settlement. */
  held: false;
  warning: string | null;
}

/**
 * The settlement beside its clearance. The total and the due date are
 * passed through untouched; clearance only adds a warning (ruling 24l:
 * the engine counts 14 days from the last working date and the app
 * never holds it).
 */
export function settlementBeside(s: { total: string; dueOn: string },
  today: string, c: Clearance): SettlementBeside {
  const dueInDays = daysBetween(today, s.dueOn);
  return { total: s.total, dueOn: s.dueOn, dueInDays, held: false,
    warning: !c.outstanding ? null : `${c.text} The settlement is still ` +
      `due ${dueInDays < 0 ? `${-dueInDays} days ago` : dueInDays === 0
        ? "today" : `in ${dueInDays} days`} (${SETTLEMENT_DUE_DAYS} days ` +
      "from the last working day) and is not held for clearance." };
}

/* ---------------------------------------------------------------- *
 * Idea 2: no credentials in the knowledge wiki
 * ---------------------------------------------------------------- */

const luhn = (digits: string): boolean => {
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (dbl) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
};

interface Shape { why: string; re: RegExp }

const WORDS = "pass(?:word|wd|code|phrase)?|pwd|secret|token|pin|otp|" +
  "api[ _-]?key";

const SHAPES: readonly Shape[] = [
  { why: "a password or key written out",
    re: new RegExp(`\\b(?:${WORDS})\\b\\s*(?:is|was|are|=|:|-)\\s*\\S{3,}`,
      "i") },
  { why: "a private key block", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { why: "a cloud access key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { why: "a code host token", re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
  { why: "a chat token", re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/ },
  { why: "an API secret key", re: /\bsk-[A-Za-z0-9_-]{16,}/ },
  { why: "a signed token",
    re: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\./ },
  { why: "a web address with a login in it",
    re: /[a-z]+:\/\/[^\s/:@]+:[^\s/@]+@/i },
  { why: "an authorisation header",
    re: /\bbearer\s+[A-Za-z0-9._~+/=-]{16,}/i },
  { why: "a long secret in hexadecimal", re: /\b[0-9a-f]{32,}\b/i },
];

const looksRandom = (t: string): boolean =>
  (t.match(/[A-Za-z0-9+/_=-]{28,}/g) ?? []).some((w) =>
    /[a-z]/.test(w) && /[A-Z]/.test(w) && /\d/.test(w));

const hasCard = (t: string): boolean =>
  (t.match(/\b(?:\d[ -]?){13,19}\b/g) ?? []).some((m) => {
    const digits = m.replace(/[ -]/g, "");
    return digits.length >= 13 && luhn(digits);
  });

export interface GuardResult { ok: boolean; reasons: string[] }

export const GUARD_MESSAGE = "This looks like a password, key or " +
  "token. Do not write it here. IT rotates access when you leave. The " +
  "check is a hint and can miss things.";

/** Text that looks like a credential is refused (spec idea 2). */
export function credentialGuard(text: string): GuardResult {
  const reasons = SHAPES.filter((s) => s.re.test(text)).map((s) => s.why);
  if (looksRandom(text)) reasons.push("a long random string");
  if (hasCard(text)) reasons.push("a card number");
  return { ok: reasons.length === 0, reasons };
}

/* ---------------------------------------------------------------- *
 * Idea 3 and 7: surveys and the pulse (aggregates only)
 * ---------------------------------------------------------------- */

export interface Answer { group: string; value: string }

export interface Tally {
  group: string;
  n: number | null;
  hidden: boolean;
  why: GroupShown["why"];
  /** value to count; null when hidden. */
  counts: Record<string, number> | null;
}

/** Aggregates by group; a hidden group carries no counts and no n. */
export function tallyAnswers(answers: readonly Answer[], min: number,
  totalShown = true): Tally[] {
  const keys = [...new Set(answers.map((a) => a.group))].sort();
  const rows = keys.map((k) => ({ key: k,
    n: answers.filter((a) => a.group === k).length }));
  return suppressRows(rows, min, totalShown).map((r) => {
    if (r.hidden) return { group: r.key, n: null, hidden: true,
      why: r.why, counts: null };
    const counts: Record<string, number> = {};
    for (const a of answers) {
      if (a.group === r.key) counts[a.value] = (counts[a.value] ?? 0) + 1;
    }
    return { group: r.key, n: r.n, hidden: false, why: null, counts };
  });
}

/** The follow-up survey is due this many days after the last day. */
export const SURVEY_DAYS = 30;
export const surveyDueOn = (lastDay: string, days = SURVEY_DAYS): string =>
  addDays(lastDay, days);

/** The pulse is asked on Fridays (5 = Friday, 0 = Sunday). */
export const isPulseDay = (date: string, weekday: (d: string) => number,
  day = 5): boolean => weekday(date) === day;

/** The week key of a date: the Monday of its week. */
export function weekOf(date: string, weekday: (d: string) => number): string {
  const w = weekday(date);
  return addDays(date, -((w + 6) % 7));
}

/* ---------------------------------------------------------------- *
 * Idea 5: decision post-mortem (by decision type only)
 * ---------------------------------------------------------------- */

export type DecisionType = "hire" | "promotion" | "budget";
export type DecisionResult = "met" | "partly" | "not-met";

export interface Decision {
  id: string;
  type: DecisionType;
  title: string;
  expected: string;
  measure: string;
  reviewOn: string;
  recordedOn: string;
  /** The role that recorded it, never a name in aggregates. */
  recordedByRole: string;
  result: DecisionResult | null;
  learned: string;
  reviewedOn: string | null;
}

export const mayReview = (d: Decision, today: string): boolean =>
  today >= d.reviewOn;

export interface TypeAggregate {
  type: DecisionType;
  total: number;
  reviewed: number;
  met: number;
  partly: number;
  notMet: number;
  overdue: number;
}

/**
 * Learning data by decision type. There is no person, manager or team
 * field on purpose: it is not a ranking and carries no accuracy score.
 */
export function aggregateDecisions(ds: readonly Decision[], today: string)
  : TypeAggregate[] {
  const types: DecisionType[] = ["hire", "promotion", "budget"];
  return types.map((type) => {
    const mine = ds.filter((d) => d.type === type);
    const done = mine.filter((d) => d.result !== null);
    const count = (r: DecisionResult): number =>
      done.filter((d) => d.result === r).length;
    return { type, total: mine.length, reviewed: done.length,
      met: count("met"), partly: count("partly"), notMet: count("not-met"),
      overdue: mine.filter((d) => d.result === null &&
        today > d.reviewOn).length };
  });
}

/* ---------------------------------------------------------------- *
 * Idea 6: retention-risk indicators (no score, basis shown)
 * ---------------------------------------------------------------- */

export const RETENTION_RULES_VERSION = "ret-1";

export interface RetentionInput {
  employeeId: string;
  /** Days of unplanned leave (not the reason), last 6 months. */
  absenceDays: number;
  absenceDaysBefore: number;
  /** HR only: the sick-leave part of absenceDays. */
  sickDays: number;
  /** Overtime hours a month, oldest first (3 months). */
  overtime: readonly number[];
  /** 0 (band floor) to 1 (band top), null when unknown. */
  payPosition: number | null;
  /** Final ratings of the last closed cycles, oldest first. */
  ratings: readonly number[];
  monthsSinceGradeChange: number | null;
}

export interface Indicator {
  id: "absence" | "overtime" | "pay" | "appraisal" | "stalled";
  sentence: string;
  /** The inputs it read, as shown to the viewer. */
  inputs: string[];
  rule: string;
  ruleVersion: string;
}

const RULE = (t: string): string => `${t} (rules ${RETENTION_RULES_VERSION})`;

/** Each indicator a prompt for a conversation; there is no score. */
export function retentionIndicators(i: RetentionInput): Indicator[] {
  const out: Indicator[] = [];
  const v = RETENTION_RULES_VERSION;
  if (i.absenceDays >= 6 && i.absenceDays >= 2 * i.absenceDaysBefore) {
    out.push({ id: "absence", sentence: `Unplanned leave rose from ` +
      `${i.absenceDaysBefore} to ${i.absenceDays} days (6 months against ` +
      "the 6 before).", inputs: [`${i.absenceDays} days`,
      `${i.absenceDaysBefore} days before`],
    rule: RULE("6 days or more, at least double the 6 months before"),
    ruleVersion: v });
  }
  const [first, , last] = i.overtime;
  if (first !== undefined && last !== undefined && last >= 15 &&
    last >= 1.5 * Math.max(first, 1)) {
    out.push({ id: "overtime", sentence: `Overtime rose from ${first} to ` +
      `${last} hours a month over 3 months.`, inputs: i.overtime.map(
      (h) => `${h} h`), rule: RULE("15 hours or more, one and a half " +
      "times the first month"), ruleVersion: v });
  }
  if (i.payPosition !== null && i.payPosition <= 0.25) {
    out.push({ id: "pay", sentence: "Basic pay is in the lowest quarter of " +
      "the grade band.", inputs: [`${Math.round(i.payPosition * 100)}% up ` +
      "the band"], rule: RULE("at or below 25% up the band"),
    ruleVersion: v });
  }
  const [r1, r2] = i.ratings.slice(-2);
  if (r1 !== undefined && r2 !== undefined && r2 < r1) {
    out.push({ id: "appraisal", sentence: `The last appraisal rating fell ` +
      `from ${r1} to ${r2}.`, inputs: [`${r1}`, `${r2}`],
    rule: RULE("the latest closed rating is lower than the one before"),
    ruleVersion: v });
  }
  if (i.monthsSinceGradeChange !== null && i.monthsSinceGradeChange >= 48) {
    out.push({ id: "stalled", sentence: `No grade change or move for ` +
      `${Math.floor(i.monthsSinceGradeChange / 12)} years.`,
    inputs: [`${i.monthsSinceGradeChange} months`],
    rule: RULE("48 months or more in the same grade"), ruleVersion: v });
  }
  return out;
}

/* ---------------------------------------------------------------- *
 * Idea 8: data room links
 * ---------------------------------------------------------------- */

export interface RoomLink {
  id: string;
  token: string;
  label: string;
  docIds: string[];
  /** Epoch milliseconds; the demo's clock is passed in. */
  expiresAt: number;
  revoked: boolean;
}

export type OpenOutcome = "ok" | "expired" | "revoked" | "not-in-link" |
  "unknown";

export function openOutcome(link: RoomLink | undefined, docId: string,
  now: number): OpenOutcome {
  if (link === undefined) return "unknown";
  if (link.revoked) return "revoked";
  if (now >= link.expiresAt) return "expired";
  return link.docIds.includes(docId) ? "ok" : "not-in-link";
}

/* ---------------------------------------------------------------- *
 * Idea 9: ESG (pay parity, counts, commuting estimate)
 * ---------------------------------------------------------------- */

export interface EsgPerson {
  id: string;
  gender: "female" | "male";
  grade: number;
  basic: number;
  uaeNational: boolean;
  nationality: string;
  homeArea: string | null;
  remoteDays: number;
  leaveDays: number;
}

export const GRADE_BANDS: readonly { id: string; label: string;
  from: number; to: number }[] = [
  { id: "g1-4", label: "Grades 1 to 4", from: 1, to: 4 },
  { id: "g5-7", label: "Grades 5 to 7", from: 5, to: 7 },
  { id: "g8-10", label: "Grades 8 to 10", from: 8, to: 10 },
];

export interface ParityBand {
  id: string;
  label: string;
  /** women's average basic pay as a percentage of men's; null if hidden */
  ratioPct: number | null;
  hidden: boolean;
  /** Counts are never printed per band: a hidden band must not be
   * recoverable from the company totals. */
  why: string | null;
}

export interface Parity {
  bands: ParityBand[];
  /** Combined over the shown bands only; null when none shows. */
  companyPct: number | null;
  left: string[];
  basis: string;
}

const avg = (xs: readonly number[]): number =>
  xs.reduce((a, b) => a + b, 0) / xs.length;

export function payParity(people: readonly EsgPerson[], min: number): Parity {
  const m = minGroupOf(min);
  const bands = GRADE_BANDS.map((b): ParityBand => {
    const inBand = people.filter((p) => p.grade >= b.from && p.grade <= b.to);
    const f = inBand.filter((p) => p.gender === "female");
    const g = inBand.filter((p) => p.gender === "male");
    if (f.length < m || g.length < m) return { id: b.id, label: b.label,
      ratioPct: null, hidden: true, why: `Fewer than ${m} women or men` };
    return { id: b.id, label: b.label, hidden: false, why: null,
      ratioPct: Math.round(1000 * avg(f.map((p) => p.basic)) /
        avg(g.map((p) => p.basic))) / 10 };
  });
  const shown = bands.filter((b) => !b.hidden);
  const weight = (id: string): number => people.filter((p) => {
    const b = GRADE_BANDS.find((x) => x.id === id)!;
    return p.grade >= b.from && p.grade <= b.to;
  }).length;
  const total = shown.reduce((n, b) => n + weight(b.id), 0);
  const companyPct = shown.length === 0 ? null
    : Math.round(10 * shown.reduce((n, b) => n + b.ratioPct! * weight(b.id),
      0) / total) / 10;
  return { bands, companyPct,
    left: bands.filter((b) => b.hidden).map((b) => b.label),
    basis: "Average basic pay of women as a percentage of men's, inside " +
      "each grade band; basic pay only; a band shows only when it has at " +
      `least ${m} women and ${m} men.` };
}

export interface HeadCounts {
  total: number;
  women: number;
  men: number;
  uaeNationals: number;
  nationalities: number;
  /** null: a breakdown under the minimum is not shown. */
  uaeShare: number | null;
}

export function headCounts(people: readonly EsgPerson[]): HeadCounts {
  const n = people.length;
  const uae = people.filter((p) => p.uaeNational).length;
  return { total: n, women: people.filter((p) => p.gender === "female")
    .length, men: people.filter((p) => p.gender === "male").length,
  uaeNationals: uae,
  nationalities: new Set(people.map((p) => p.nationality)).size,
  uaeShare: n === 0 ? null : Math.round(1000 * uae / n) / 10 };
}

export interface DistanceBand { area: string; km: number | null;
  source: string }
export interface Factor { mode: string; kgPerKm: number | null;
  source: string }

export interface Emissions {
  computed: boolean;
  reason: string | null;
  tonnes: number | null;
  people: number;
  skipped: number;
  inputs: { area: string; km: number; source: string }[];
  factor: { mode: string; kgPerKm: number; source: string } | null;
  method: string[];
}

/** Commuting days a year: working days less remote and leave days. */
export const WORKING_DAYS_YEAR = 260;

/**
 * Estimated yearly commuting emissions from the DECLARED home area and
 * remote days. Every distance band and factor is a tenant entry with a
 * stated source; with a missing value or an empty source, nothing is
 * computed and the reason is said. No number here is built in.
 */
export function commutingEmissions(people: readonly EsgPerson[],
  bands: readonly DistanceBand[], factor: Factor | null,
  minPeople: number): Emissions {
  const method = [
    "Per person: distance for the declared home area (one way, km) x 2 x " +
    "commuting days x emission factor per km.",
    `Commuting days = ${WORKING_DAYS_YEAR} working days less remote days ` +
    "(a year) less leave and holiday days (a company entry).",
    "Distances and the factor are entered by the company with their " +
    "sources; none is built into the product.",
  ];
  const none = (reason: string): Emissions => ({ computed: false, reason,
    tonnes: null, people: 0, skipped: people.length, inputs: [],
    factor: null, method });
  if (factor === null || factor.kgPerKm === null ||
    factor.source.trim() === "") return none("The emission factor or its " +
    "source is not entered.");
  const used = bands.filter((b) => b.km !== null && b.source.trim() !== "");
  let kg = 0;
  let counted = 0;
  const seen = new Set<string>();
  for (const p of people) {
    const band = used.find((b) => b.area === p.homeArea);
    if (band === undefined || band.km === null) continue;
    const days = Math.max(0, WORKING_DAYS_YEAR - p.remoteDays - p.leaveDays);
    kg += band.km * 2 * days * factor.kgPerKm;
    counted += 1;
    seen.add(band.area);
  }
  if (counted < minGroupOf(minPeople)) return none(`Fewer than ` +
    `${minGroupOf(minPeople)} people have a declared home area with an ` +
    "entered distance.");
  return { computed: true, reason: null, tonnes: Math.round(kg) / 1000,
    people: counted, skipped: people.length - counted,
    inputs: used.filter((b) => seen.has(b.area)).map((b) => ({ area: b.area,
      km: b.km!, source: b.source })),
    factor: { mode: factor.mode, kgPerKm: factor.kgPerKm,
      source: factor.source }, method };
}

/* ---------------------------------------------------------------- *
 * Idea 10: alumni and the boomerang alert
 * ---------------------------------------------------------------- */

export interface Alumnus {
  id: string;
  name: string;
  lastJobKey: string;
  lastJobText: string;
  departmentId: string;
  leftOn: string;
  /** Consent given at exit; null: never asked (never listed). */
  consent: { on: string; wording: string; withdrawnOn: string | null } | null;
}

export const isListed = (a: Alumnus): boolean =>
  a.consent !== null && a.consent.withdrawnOn === null;

export interface OpenRole { id: string; jobKey: string; jobText: string;
  departmentId: string }

export interface Boomerang { alumnusId: string; roleId: string;
  reason: string }

export function boomerangs(alumni: readonly Alumnus[],
  roles: readonly OpenRole[]): Boomerang[] {
  const out: Boomerang[] = [];
  for (const a of alumni.filter(isListed)) {
    for (const r of roles) {
      if (a.lastJobKey === r.jobKey) out.push({ alumnusId: a.id,
        roleId: r.id, reason: `Last role was ${a.lastJobText}, the same ` +
        "job as this opening." });
      else if (a.departmentId === r.departmentId) out.push({
        alumnusId: a.id, roleId: r.id, reason: "Worked in the same " +
        "department as this opening." });
    }
  }
  return out;
}
