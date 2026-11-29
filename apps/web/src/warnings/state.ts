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
    "grievance" | "answered" | "revoked";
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
    on: string; by: string };

export const WARN_INITIAL: WarnSlice = { warnCases: [],
  warnSettings: DEFAULT_SETTINGS, warnSeq: 1 };

export const referenceOf = (on: string, n: number): string =>
  `WRN-${on.slice(0, 4)}-${String(n).padStart(4, "0")}`;

const blank = (x: string): boolean => x.trim() === "";

/** Do two cases (same person, same rule) share an evidence date? */
const overlaps = (cases: readonly WarnCase[], d: CaseDraft): boolean =>
  cases.some((c) => c.employeeId === d.employeeId &&
    c.ruleId === d.ruleId && c.evidence.some((e) =>
      d.evidence.includes(e)));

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
      if (a.type === "warn-decline" && blank(a.reason)) return s;
      const declined = a.type === "warn-decline";
      const c: WarnCase = { ...d, id: `warn-${s.warnSeq}`,
        reference: referenceOf(d.bookedOn, s.warnSeq),
        status: declined ? "declined" : "booked", edited: false,
        reason: declined ? a.reason.trim() : "", statement: null,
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
        blank(a.letter.en) || blank(a.letter.ar) ? null
        : { ...c, letter: a.letter, edited: true,
          events: add(c, "letter", c.bookedOn, c.bookedBy) }) as S;
    case "warn-issue":
      return change(s, a.id, (c) => c.status !== "booked" ||
        c.statement === null ? null : { ...c, status: "issued",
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
    case "warn-settings": {
      const next = { ...s.warnSettings, ...a.settings,
        version: s.warnSettings.version + 1 };
      return { ...s, warnSettings: next };
    }
  }
}
