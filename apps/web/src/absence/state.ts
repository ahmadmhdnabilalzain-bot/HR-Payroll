import type { Role } from "../demo/state";

/**
 * Absence records (24bb): what HR records when a person was away,
 * the proof that comes later, the decisions on a no-show, the company's
 * leave policy values and the call log. One slice in the demo store.
 * Nothing here reads a clock or a random source: every action carries
 * its own date, time and room id. Files are never stored here, only
 * their names and sizes (the bytes stay in people/files/blobs.ts).
 */
export type AbsenceKind = "sick" | "maternity" | "parental" |
  "bereavement" | "study" | "annual" | "unpaid" | "unauthorised";

export interface Proof {
  docType: string;
  version: number;
  fileName: string;
  bytes: number;
  receivedOn: string;
  /** Who received it: the person, or HR for them. */
  receivedBy: string;
  /** Set when HR added it on the person's behalf. */
  onBehalfOf: string | null;
}

export interface AbsenceRecord {
  id: string;
  employeeId: string;
  kind: AbsenceKind;
  startDate: string;
  endDate: string;
  /** Days the record takes, counted by the rule's basis. */
  days: number;
  /** HR's words; never shown to a manager or IT. */
  reason: string;
  origin: "no-show" | "hr";
  /** `${employeeId}|${date}` of the no-show it settles, if any. */
  noShowKey: string | null;
  proofNeeded: boolean;
  proof: Proof | null;
  recordedBy: string;
  role: Role;
  recordedOn: string;
  /** Taken back (never deleted). */
  voided: boolean;
  /** HR's words when an unauthorised absence was later justified
   * (24bk); null while none was recorded. HR only, never audited. */
  justification?: string | null;
}

export type RecordDraft = Omit<AbsenceRecord, "id" | "proof" | "voided" |
  "justification">;

export interface NoShowMark {
  key: string;
  employeeId: string;
  date: string;
  status: "kept-open" | "settled";
  by: string;
  on: string;
}

export interface CallLog {
  id: string;
  /** The person who was called. */
  withId: string;
  by: string;
  /** Demo time, `YYYY-MM-DDTHH:MM`. */
  at: string;
  url: string;
}

export interface PolicyChange { version: number; by: string; on: string;
  values: Record<string, number | boolean> }

export interface AbsenceSettings {
  /** "HH:MM": after this no logged attendance is an unexplained absence. */
  cutoff: string;
  /** Null: the tenant's own setting stands (default off). */
  callsProvider: "off" | "meeting-link" | null;
  callsBaseUrl: string;
  /** The Bradford score (S x S x D) is shown only while this is on;
   * off by default, so the untouched story is as it was. */
  bradfordOn?: boolean;
  /** Scores from which a trigger band applies, rising. */
  bradfordBands?: number[];
}

export interface AbsenceSlice {
  absences: AbsenceRecord[];
  absenceMarks: Record<string, NoShowMark>;
  absenceCalls: CallLog[];
  /** Newest last; the last entry is the policy in force. */
  absencePolicy: PolicyChange[];
  absenceSettings: AbsenceSettings;
  absenceSeq: number;
}

export type AbsenceAction =
  | { type: "absence-record"; draft: RecordDraft }
  | { type: "absence-void"; id: string }
  | { type: "absence-justify"; id: string; kind: AbsenceKind;
    days: number; proofNeeded: boolean; justification: string;
    by: string; on: string }
  | { type: "absence-proof"; id: string; proof: Proof }
  | { type: "absence-keep-open"; employeeId: string; date: string;
    by: string; on: string }
  | { type: "absence-policy"; by: string; on: string;
    values: Record<string, number | boolean> }
  | { type: "absence-settings"; settings: Partial<AbsenceSettings> }
  | { type: "absence-call"; call: Omit<CallLog, "id"> };

export const ABSENCE_INITIAL: AbsenceSlice = { absences: [],
  absenceMarks: {}, absenceCalls: [], absencePolicy: [],
  absenceSettings: { cutoff: "10:00", callsProvider: null,
    callsBaseUrl: "https://meet.jit.si" },
  absenceSeq: 1 };

export const noShowKey = (employeeId: string, date: string): string =>
  `${employeeId}|${date}`;

/** The company's policy values in force (none: the law's own). */
export const policyOf = (s: Pick<AbsenceSlice, "absencePolicy">):
  Record<string, number | boolean> =>
  s.absencePolicy.at(-1)?.values ?? {};

export function reduceAbsence<S extends AbsenceSlice>(s: S,
  a: AbsenceAction): S {
  switch (a.type) {
    case "absence-record": {
      const d = a.draft;
      if (d.endDate < d.startDate || d.days < 1) return s;
      const rec: AbsenceRecord = { ...d, id: `abs-${s.absenceSeq}`,
        proof: null, voided: false, justification: null };
      const marks = d.noShowKey === null ? s.absenceMarks
        : { ...s.absenceMarks, [d.noShowKey]: { key: d.noShowKey,
          employeeId: d.employeeId, date: d.startDate, status: "settled",
          by: d.recordedBy, on: d.recordedOn } };
      return { ...s, absenceSeq: s.absenceSeq + 1,
        absences: [rec, ...s.absences], absenceMarks: marks };
    }
    case "absence-void":
      return { ...s, absences: s.absences.map((r) => r.id === a.id
        ? { ...r, voided: true } : r),
      // A settled no-show opens again when its record is taken back.
      absenceMarks: Object.fromEntries(Object.entries(s.absenceMarks)
        .filter(([k]) => !s.absences.some((r) => r.id === a.id &&
          r.noShowKey === k))) };
    case "absence-justify":
      // An unauthorised absence turns into the leave HR was told of.
      return { ...s, absences: s.absences.map((r) => r.id === a.id &&
        !r.voided && r.kind === "unauthorised" && a.kind !== "unauthorised"
        ? { ...r, kind: a.kind, days: a.days, proofNeeded: a.proofNeeded,
          justification: a.justification.trim() } : r) };
    case "absence-proof":
      return { ...s, absences: s.absences.map((r) => r.id === a.id &&
        r.proof === null ? { ...r, proof: a.proof } : r) };
    case "absence-keep-open": {
      const key = noShowKey(a.employeeId, a.date);
      if (s.absenceMarks[key]?.status === "settled") return s;
      return { ...s, absenceMarks: { ...s.absenceMarks, [key]: { key,
        employeeId: a.employeeId, date: a.date, status: "kept-open",
        by: a.by, on: a.on } } };
    }
    case "absence-policy":
      return { ...s, absencePolicy: [...s.absencePolicy,
        { version: s.absencePolicy.length + 1, by: a.by, on: a.on,
          values: a.values }] };
    case "absence-settings":
      return { ...s, absenceSettings: { ...s.absenceSettings,
        ...a.settings } };
    case "absence-call":
      return { ...s, absenceCalls: [...s.absenceCalls,
        { ...a.call, id: `call-${s.absenceCalls.length + 1}` }] };
  }
}
