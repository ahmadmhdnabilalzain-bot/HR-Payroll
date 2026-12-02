import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import { SEED_CASES, SEED_NEXT } from "./seed";

/**
 * Warnings from attendance (LEDGER 24ce). Three kinds of rule, one
 * ladder of two rungs, and the cases HR books. A rule only suggests: HR
 * books, signs off or declines (research 2026-11-29-uae-warnings-
 * discipline.md, section 4). Nothing here reads a clock or a random
 * source: every action carries its own date and author. A case freezes
 * its evidence dates, its rung and its letter when it is booked. The
 * slice is append only: a case is never deleted, a decline is a case.
 */
export type RuleKind = "late" | "absence" | "short";

/** Decree-Law 33/2021 Article 39(1) a and b. The other sanctions
 * (deduction, suspension, raise, promotion, dismissal) are not built. */
export type Rung = "caution" | "warning";

export interface WarnRule {
  id: RuleKind;
  enabled: boolean;
  /** This many events in the window ask for a letter. */
  threshold: number;
  windowDays: number;
}

export interface Template { en: string; ar: string }

export interface WarnSettings {
  rules: WarnRule[];
  /** The steps in order; an earlier letter moves the next one up. */
  ladder: Rung[];
  /** How far back an earlier letter still counts on the ladder. */
  ladderDays: number;
  /** The standard working day, in minutes (24bl: a client setting). */
  standardMinutes: number;
  /** Days from finding a violation to accusing, and from the end of the
   * investigation to imposing (Executive Regulation, shown never held). */
  discoverDays: number;
  imposeDays: number;
  /** Null: the catalogue's prepared wording stands. */
  templates: Record<Rung, Template | null>;
  version: number;
}

export const DEFAULT_SETTINGS: WarnSettings = {
  // Example values, all off: the client's own penalty regulation sets them.
  rules: [
    { id: "late", enabled: false, threshold: 3, windowDays: 30 },
    { id: "absence", enabled: false, threshold: 1, windowDays: 30 },
    { id: "short", enabled: false, threshold: 3, windowDays: 30 },
  ],
  ladder: ["caution", "warning", "warning"],
  ladderDays: 365,
  standardMinutes: 480,
  discoverDays: 30,
  imposeDays: 60,
  templates: { caution: null, warning: null },
  version: 0,
};

export type CaseStatus = "declined" | "booked" | "issued" | "revoked";

export interface CaseEvent {
  kind: "booked" | "declined" | "statement" | "letter" | "issued" |
    "grievance" | "answered" | "revoked" | "evidence" | "finding";
  on: string;
  by: string;
}

export interface Statement {
  text: string;
  on: string;
  by: string;
  /** True when HR wrote it down for the person. */
  forPerson: boolean;
}

export interface Note { text: string; on: string; by: string }

/**
 * The grounds the law names for sick leave that is not paid (DL 33/2021
 * Art 31(4); ER 1/2022 Art 20, as we read it): illness from alcohol or
 * drugs (the authority report is required), or from breaking safety
 * instructions. Nothing else is offered: the text names no other.
 */
export type SickGround = "alcohol-drugs" | "safety-breach";

/** HR's finding, recorded after the steps. The system never reaches it. */
export interface SickFinding {
  /** True: HR found the days unpaid; false: HR found they are paid. */
  unpaid: boolean;
  /** The evidence dates HR found unpaid (a subset); none when paid. */
  days: string[];
  note: string;
  on: string;
  by: string;
}

/** What a misconduct case about sick leave adds to a case (24ce+). */
export interface SickCase {
  ground: SickGround;
  /** `rec:<absence record id>` or `req:<leave request id>`. */
  source: string;
  /** The authority's report is held (required for alcohol or drugs). */
  authorityReport: boolean;
  /** The medical report is held. */
  medicalReport: boolean;
  /** The worker's awareness of the safety instruction is confirmed
   * (ER Art 20; needed for a safety-instructions ground). */
  awareness?: boolean;
  finding: SickFinding | null;
}

export interface SickDraft {
  employeeId: string;
  ground: SickGround;
  source: string;
  /** The sick days the case is about, frozen. */
  days: string[];
  authorityReport: boolean;
  medicalReport: boolean;
  awareness?: boolean;
  bookedOn: string;
  bookedBy: string;
}

export interface WarnCase {
  id: string;
  /** "WRN-2026-0001". */
  reference: string;
  employeeId: string;
  ruleId: RuleKind;
  rung: Rung;
  /** The rung after this one, for the line on repetition; null at the
   * end of the ladder. */
  nextRung: Rung | null;
  /** True when earlier letters had already used every step. */
  ladderEnded: boolean;
  /** Frozen: the dates that made the suggestion. */
  evidence: string[];
  threshold: number;
  windowDays: number;
  status: CaseStatus;
  bookedOn: string;
  bookedBy: string;
  /** The letter as booked, then as HR edited it. */
  letter: Template;
  edited: boolean;
  /** HR's reason for a decline, or for taking an issued letter back. */
  reason: string;
  statement: Statement | null;
  issuedOn: string | null;
  grievance: Note | null;
  outcome: Note | null;
  events: CaseEvent[];
  /** Set only on an ER case about sick leave and misconduct. It uses
   * this case's own steps: statement, decision, sign-off, take-back. */
  sick?: SickCase;
}

export type CaseDraft = Omit<WarnCase, "id" | "reference" | "status" |
  "edited" | "reason" | "statement" | "issuedOn" | "grievance" |
  "outcome" | "events">;

export interface WarnSlice {
  warnCases: WarnCase[];
  warnSettings: WarnSettings;
  warnSeq: number;
}

export type WarnAction =
  | { type: "warn-book"; draft: CaseDraft }
  | { type: "warn-decline"; draft: CaseDraft; reason: string }
  | { type: "warn-statement"; id: string; text: string; on: string;
    by: string; forPerson: boolean }
  | { type: "warn-letter"; id: string; letter: Template }
  | { type: "warn-issue"; id: string; on: string; by: string }
  | { type: "warn-grieve"; id: string; text: string; on: string;
    by: string }
  | { type: "warn-answer"; id: string; text: string; on: string;
    by: string }
  | { type: "warn-revoke"; id: string; reason: string; on: string;
    by: string }
  | { type: "warn-settings"; settings: Partial<WarnSettings>;
    on: string; by: string }
  | { type: "warn-sick-open"; draft: SickDraft }
  | { type: "warn-sick-evidence"; id: string; authorityReport: boolean;
    medicalReport: boolean; awareness?: boolean; on: string; by: string }
  | { type: "warn-sick-decide"; id: string; unpaid: boolean;
    days: string[]; note: string; on: string; by: string };

/** No case at all: the slice before the demo's seed (tests start here
 * to walk a flow from nothing). */
export const WARN_EMPTY: WarnSlice = { warnCases: [],
  warnSettings: DEFAULT_SETTINGS, warnSeq: 1 };

/** The start state: the seeded history (seed.ts), every rule off. */
export const WARN_INITIAL: WarnSlice = { warnCases: [...SEED_CASES],
  warnSettings: DEFAULT_SETTINGS, warnSeq: SEED_NEXT };

export const referenceOf = (on: string, n: number): string =>
  `WRN-${on.slice(0, 4)}-${String(n).padStart(4, "0")}`;

const blank = (x: string): boolean => x.trim() === "";

/** Do two cases (same person, same rule) share an evidence date? */
const overlaps = (cases: readonly WarnCase[], d: CaseDraft): boolean =>
  cases.some((c) => c.sick === undefined && c.employeeId === d.employeeId &&
    c.ruleId === d.ruleId && c.evidence.some((e) =>
      d.evidence.includes(e)));

/** A sick-leave case already holds one of these days for the person
 * (a declined or taken-back one does not count). */
export const sickOverlaps = (cases: readonly WarnCase[],
  d: SickDraft): boolean =>
  cases.some((c) => c.sick !== undefined && c.employeeId === d.employeeId &&
    c.status !== "revoked" && c.evidence.some((e) => d.days.includes(e)));

/** The decision is allowed: a statement is held, and for an unpaid
 * finding the ground's evidence is held too (the authority report for
 * alcohol or drugs; the worker's awareness for safety instructions). */
export function sickMayDecide(c: WarnCase, unpaid: boolean): boolean {
  if (c.sick === undefined || c.status !== "booked" ||
    c.statement === null) return false;
  if (!unpaid) return true;
  // Alcohol or drugs: the authority's report. Safety instructions:
  // the worker's confirmed awareness of the instruction (ER Art 20).
  if (c.sick.ground === "alcohol-drugs") return c.sick.authorityReport;
  return c.sick.awareness === true;
}

function change(s: WarnSlice, id: string,
  fn: (c: WarnCase) => WarnCase | null): WarnSlice {
  const at = s.warnCases.findIndex((c) => c.id === id);
  const c = s.warnCases[at];
  if (c === undefined) return s;
  const next = fn(c);
  if (next === null) return s;
  return { ...s, warnCases: s.warnCases.map((x, i) =>
    i === at ? next : x) };
}

const add = (c: WarnCase, kind: CaseEvent["kind"], on: string,
  by: string): CaseEvent[] => [...c.events, { kind, on, by }];

export function reduceWarn<S extends WarnSlice>(s: S, a: WarnAction): S {
  switch (a.type) {
    case "warn-book":
    case "warn-decline": {
      const d = a.draft;
      if (d.evidence.length === 0 || overlaps(s.warnCases, d)) return s;
      if (a.type === "warn-decline" && !isDeclineReason(a.reason)) return s;
      const declined = a.type === "warn-decline";
      const c: WarnCase = { ...d, id: `warn-${s.warnSeq}`,
        reference: referenceOf(d.bookedOn, s.warnSeq),
        status: declined ? "declined" : "booked", edited: false,
        reason: declined ? cleanReason(a.reason) : "", statement: null,
        issuedOn: null, grievance: null, outcome: null,
        events: [{ kind: declined ? "declined" : "booked",
          on: d.bookedOn, by: d.bookedBy }] };
      return { ...s, warnSeq: s.warnSeq + 1,
        warnCases: [c, ...s.warnCases] };
    }
    case "warn-statement":
      return change(s, a.id, (c) => c.status !== "booked" ||
        blank(a.text) ? null : { ...c, statement: { text: a.text.trim(),
        on: a.on, by: a.by, forPerson: a.forPerson },
      events: add(c, "statement", a.on, a.by) }) as S;
    case "warn-letter":
      return change(s, a.id, (c) => c.status !== "booked" ||
        c.sick !== undefined || blank(a.letter.en) || blank(a.letter.ar) ? null
        : { ...c, letter: a.letter, edited: true,
          events: add(c, "letter", c.bookedOn, c.bookedBy) }) as S;
    case "warn-issue":
      return change(s, a.id, (c) => c.status !== "booked" ||
        c.statement === null || (c.sick !== undefined &&
          c.sick.finding === null) ? null : { ...c, status: "issued",
        issuedOn: a.on, events: add(c, "issued", a.on, a.by) }) as S;
    case "warn-grieve":
      return change(s, a.id, (c) => c.status !== "issued" ||
        c.grievance !== null || blank(a.text) ? null
        : { ...c, grievance: { text: a.text.trim(), on: a.on, by: a.by },
          events: add(c, "grievance", a.on, a.by) }) as S;
    case "warn-answer":
      return change(s, a.id, (c) => c.grievance === null ||
        c.outcome !== null || blank(a.text) ? null
        : { ...c, outcome: { text: a.text.trim(), on: a.on, by: a.by },
          events: add(c, "answered", a.on, a.by) }) as S;
    case "warn-revoke":
      return change(s, a.id, (c) => c.status !== "issued" ||
        blank(a.reason) ? null : { ...c, status: "revoked",
        reason: a.reason.trim(), events: add(c, "revoked", a.on,
          a.by) }) as S;
    case "warn-sick-open": {
      const d = a.draft;
      if (d.days.length === 0 || sickOverlaps(s.warnCases, d)) return s;
      const c: WarnCase = { id: `warn-${s.warnSeq}`,
        reference: referenceOf(d.bookedOn, s.warnSeq),
        employeeId: d.employeeId, ruleId: "absence", rung: "caution",
        nextRung: null, ladderEnded: false, evidence: [...d.days].sort(),
        threshold: 1, windowDays: 0, status: "booked",
        bookedOn: d.bookedOn, bookedBy: d.bookedBy,
        letter: { en: "", ar: "" }, edited: false, reason: "",
        statement: null, issuedOn: null, grievance: null, outcome: null,
        events: [{ kind: "booked", on: d.bookedOn, by: d.bookedBy }],
        sick: { ground: d.ground, source: d.source,
          authorityReport: d.authorityReport,
          medicalReport: d.medicalReport,
          awareness: d.awareness === true, finding: null } };
      return { ...s, warnSeq: s.warnSeq + 1,
        warnCases: [c, ...s.warnCases] };
    }
    case "warn-sick-evidence":
      return change(s, a.id, (c) => c.sick === undefined ||
        c.status !== "booked" || c.sick.finding !== null ? null
        : { ...c, sick: { ...c.sick, authorityReport: a.authorityReport,
          medicalReport: a.medicalReport,
          awareness: a.awareness ?? c.sick.awareness === true },
        events: add(c, "evidence", a.on, a.by) }) as S;
    case "warn-sick-decide":
      return change(s, a.id, (c) => {
        const days = [...new Set(a.days)].filter((x) =>
          c.evidence.includes(x)).sort();
        // The finding's note is its reason: the decline-reason rule.
        if (c.sick === undefined || c.sick.finding !== null ||
          !sickMayDecide(c, a.unpaid) || !isDeclineReason(a.note) ||
          (a.unpaid && days.length === 0)) return null;
        return { ...c, sick: { ...c.sick, finding: { unpaid: a.unpaid,
          days: a.unpaid ? days : [], note: cleanReason(a.note), on: a.on,
          by: a.by } }, events: add(c, "finding", a.on, a.by) };
      }) as S;
    case "warn-settings": {
      const next = { ...s.warnSettings, ...a.settings,
        version: s.warnSettings.version + 1 };
      return { ...s, warnSettings: next };
    }
  }
}
