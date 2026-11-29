import {
  ACCESS_DONE_SEED,
  ALUMNI_SEED,
  DISTANCE_SEED,
  FACTOR_SEED,
  type DistanceBand,
  type Factor,
  DECISIONS_SEED,
  INTERVIEW_COMPLETE,
  mayConfirmLastDay,
  mayReview,
  openOutcome,
  PULSE_SEED,
  REGULATED,
  ROOM_SEED,
  SEEDED_ENDINGS,
  SURVEY_SEED,
  WIKI_SEED,
  type Alumnus,
  type Answer,
  type Decision,
  type DecisionResult,
  type EndKind,
  type ExitRecord,
  type InterviewRecord,
  type RegulatedClass,
  type RoomLink,
} from "./data";
import {
  defaultFlags,
  INITIAL_SETTINGS,
  refusalFor,
  type IntelSettings,
  type ModuleId,
  type Profile,
} from "./modules";
import { createStore } from "./store";

/**
 * The people and culture slice. Pure transitions (`reduce`), one store.
 * Nothing here records WHO did an anonymous thing: a pulse answer, a
 * survey answer and a concern carry a group or a week, never a person.
 * Everything is in memory and kept for the tab (demo/persist.ts).
 */

export interface KnowledgeRec {
  employeeId: string;
  answers: Record<string, string>;
  voice: { name: string; size: number; seconds: number } | null;
  consentOn: string;
  by: "leaver" | "hr";
  successorId: string | null;
  writtenOn: string;
}

export interface WikiEntry {
  id: string;
  title: string;
  role: string;
  department: string;
  writtenOn: string;
  text: string;
  voiceNote: string | null;
  /** The leaver who wrote it; null for earlier, off-roster notes. */
  employeeId: string | null;
  managerId: string | null;
  successorId: string | null;
  expiresOn: string;
}

export interface SurveyConsent { yes: boolean; on: string; }
export interface SurveyLink { token: string; employeeId: string;
  dueOn: string; used: boolean }

export interface RoomDoc { id: string; section: string; title: string;
  enteredBy: string; enteredOn: string; fileName: string; pages: number;
  summary: string[]; live: boolean }

export interface RoomLogRow { id: string; at: number; docId: string;
  linkLabel: string; outcome: string }

export interface RetentionNote { on: string; role: string;
  outcome: "talked" | "no-action" }

export interface IntelState {
  settings: IntelSettings;
  /** Who HR has flagged as regulated (entered, never inferred). */
  regulated: Record<string, RegulatedClass>;
  endings: ExitRecord[];
  confirmed: Record<string, boolean>;
  accessDone: Record<string, string[]>;
  knowledge: Record<string, KnowledgeRec>;
  wiki: WikiEntry[];
  surveyConsent: Record<string, SurveyConsent>;
  surveyLinks: SurveyLink[];
  surveyAnswers: Answer[];
  pulse: { week: string; group: string; value: number }[];
  demoDay: string | null;
  decisions: Decision[];
  retentionNotes: Record<string, RetentionNote>;
  alumni: Alumnus[];
  /** ESG: distances and the factor are company entries with sources. */
  distances: DistanceBand[];
  factor: Factor;
  roomDocs: RoomDoc[];
  roomLinks: RoomLink[];
  roomLog: RoomLogRow[];
  seq: number;
  /** The last refusal, in words, for the screen to show. */
  note: string | null;
}

export const initialState = (): IntelState => ({
  settings: INITIAL_SETTINGS,
  regulated: { ...REGULATED },
  endings: [...SEEDED_ENDINGS],
  confirmed: {},
  accessDone: Object.fromEntries(Object.entries(ACCESS_DONE_SEED)
    .map(([k, v]) => [k, [...v]])),
  knowledge: {},
  wiki: WIKI_SEED.map((w) => ({ id: w.id, title: w.title, role: w.role,
    department: w.department, writtenOn: w.writtenOn, text: w.text,
    voiceNote: w.voiceNote, employeeId: null, managerId: null,
    successorId: null, expiresOn: "2029-12-31" })),
  surveyConsent: {},
  surveyLinks: [],
  surveyAnswers: [...SURVEY_SEED],
  pulse: [...PULSE_SEED],
  demoDay: null,
  decisions: [...DECISIONS_SEED],
  retentionNotes: {},
  alumni: [...ALUMNI_SEED],
  distances: [...DISTANCE_SEED],
  factor: { ...FACTOR_SEED },
  roomDocs: ROOM_SEED.map((d) => ({ ...d, live: false })),
  roomLinks: [],
  roomLog: [],
  seq: 1,
  note: null,
});

export type Action =
  | { type: "reset" }
  | { type: "profile"; profile: Profile }
  | { type: "flag"; id: ModuleId; on: boolean }
  | { type: "setting"; patch: Partial<IntelSettings> }
  | { type: "set-regulated"; employeeId: string; value: RegulatedClass }
  | { type: "draft-ending"; employeeId: string; regulated: RegulatedClass;
    endKind: EndKind; lastDay: string }
  | { type: "notice-received"; employeeId: string; on: string }
  | { type: "non-objection"; employeeId: string; reference: string;
    on: string }
  | { type: "notified"; employeeId: string; reference: string; on: string;
    proofFile: string }
  | { type: "interview"; employeeId: string; record: InterviewRecord }
  | { type: "confirm-last-day"; employeeId: string }
  | { type: "close-access"; employeeId: string; system: string }
  | { type: "knowledge"; rec: KnowledgeRec; title: string; role: string;
    department: string; managerId: string | null }
  | { type: "survey-consent"; employeeId: string; yes: boolean; on: string;
    lastDay: string; days: number; token: string }
  | { type: "survey-answer"; token: string; group: string; value: string }
  | { type: "pulse"; week: string; group: string; value: number }
  | { type: "demo-day"; day: string | null }
  | { type: "decision-add"; decision: Decision }
  | { type: "decision-review"; id: string; result: DecisionResult;
    learned: string; on: string }
  | { type: "retention-note"; employeeId: string; note: RetentionNote }
  | { type: "alumni-consent"; alumnus: Alumnus }
  | { type: "alumni-withdraw"; id: string; on: string }
  | { type: "esg-distance"; area: string; km: number | null;
    source: string }
  | { type: "esg-factor"; factor: Factor }
  | { type: "room-add"; doc: RoomDoc }
  | { type: "room-link"; link: RoomLink }
  | { type: "room-revoke"; id: string }
  | { type: "room-open"; token: string; docId: string; now: number };

const refuse = (s: IntelState, note: string): IntelState => ({ ...s, note });
const ok = (s: IntelState, patch: Partial<IntelState>): IntelState =>
  ({ ...s, ...patch, note: null });

const upsertEnding = (s: IntelState, e: ExitRecord): ExitRecord[] =>
  s.endings.some((x) => x.employeeId === e.employeeId)
    ? s.endings.map((x) => x.employeeId === e.employeeId ? e : x)
    : [...s.endings, e];

const patchEnding = (s: IntelState, id: string,
  f: (e: ExitRecord) => ExitRecord): IntelState => {
  const e = s.endings.find((x) => x.employeeId === id);
  return e === undefined ? refuse(s, "There is no ending for this person.")
    : ok(s, { endings: upsertEnding(s, f(e)) });
};

export function reduce(s: IntelState, a: Action): IntelState {
  switch (a.type) {
    case "reset": return initialState();
    case "profile": return ok(s, { settings: { ...s.settings,
      profile: a.profile, flags: defaultFlags(a.profile) } });
    case "flag": {
      if (a.on) {
        const why = refusalFor(a.id, s.settings);
        if (why !== null) return refuse(s, why);
      }
      return ok(s, { settings: { ...s.settings,
        flags: { ...s.settings.flags, [a.id]: a.on } } });
    }
    case "setting": return ok(s, { settings: { ...s.settings, ...a.patch } });
    case "set-regulated": return ok(s, { regulated: { ...s.regulated,
      [a.employeeId]: a.value } });
    case "draft-ending": {
      if (s.endings.some((x) => x.employeeId === a.employeeId)) {
        return refuse(s, "This person already has an ending in hand.");
      }
      return ok(s, { endings: [...s.endings, { employeeId: a.employeeId,
        regulated: a.regulated, endKind: a.endKind, noticeReceivedOn: null,
        lastDay: a.lastDay, nonObjection: null, notified: null,
        interview: null }] });
    }
    case "notice-received": return patchEnding(s, a.employeeId,
      (e) => ({ ...e, noticeReceivedOn: a.on }));
    case "non-objection": {
      if (a.reference.trim() === "" || a.on === "") {
        return refuse(s, "Enter the reference and the date.");
      }
      return patchEnding(s, a.employeeId, (e) => ({ ...e,
        nonObjection: { reference: a.reference.trim(), on: a.on } }));
    }
    case "notified": {
      if (a.reference.trim() === "" || a.proofFile.trim() === "") {
        return refuse(s, "Enter the reference and the proof file.");
      }
      return patchEnding(s, a.employeeId, (e) => ({ ...e,
        notified: { reference: a.reference.trim(), on: a.on,
          proofFile: a.proofFile.trim() } }));
    }
    case "interview": {
      if (!INTERVIEW_COMPLETE(a.record)) {
        return refuse(s, "Answer every question and give the date it " +
          "was held.");
      }
      return patchEnding(s, a.employeeId, (e) => ({ ...e,
        interview: a.record }));
    }
    case "confirm-last-day": {
      const e = s.endings.find((x) => x.employeeId === a.employeeId);
      if (e === undefined) return refuse(s, "There is no ending.");
      if (!mayConfirmLastDay(e)) {
        return refuse(s, "Record the Central Bank non-objection first.");
      }
      return ok(s, { confirmed: { ...s.confirmed,
        [a.employeeId]: true } });
    }
    case "close-access": {
      const cur = s.accessDone[a.employeeId] ?? [];
      return cur.includes(a.system) ? s : ok(s, { accessDone: {
        ...s.accessDone, [a.employeeId]: [...cur, a.system] } });
    }
    case "knowledge": return reduceKnowledge(s, a);
    case "survey-consent": {
      const links = s.surveyLinks.filter((l) => l.employeeId !==
        a.employeeId);
      const due = a.yes ? [{ token: a.token, employeeId: a.employeeId,
        dueOn: a.lastDay === "" ? a.on : addIso(a.lastDay, a.days),
        used: false }] : [];
      return ok(s, { surveyConsent: { ...s.surveyConsent,
        [a.employeeId]: { yes: a.yes, on: a.on } },
      surveyLinks: [...links, ...due] });
    }
    case "survey-answer": {
      const link = s.surveyLinks.find((l) => l.token === a.token);
      if (link === undefined || link.used) {
        return refuse(s, "This link has been used or is not valid.");
      }
      return ok(s, { surveyLinks: s.surveyLinks.map((l) => l.token ===
        a.token ? { ...l, used: true } : l),
      surveyAnswers: [...s.surveyAnswers, { group: a.group,
        value: a.value }] });
    }
    case "pulse": return ok(s, { pulse: [...s.pulse, { week: a.week,
      group: a.group, value: a.value }] });
    case "demo-day": return ok(s, { demoDay: a.day });
    case "decision-add": return ok(s, { decisions: [...s.decisions,
      a.decision] });
    case "decision-review": {
      const d = s.decisions.find((x) => x.id === a.id);
      if (d === undefined) return refuse(s, "There is no such decision.");
      if (!mayReview(d, a.on)) {
        return refuse(s, `It can be reviewed from ${d.reviewOn}.`);
      }
      if (a.learned.trim() === "") return refuse(s, "Say what was learned.");
      return ok(s, { decisions: s.decisions.map((x) => x.id === a.id
        ? { ...x, result: a.result, learned: a.learned.trim(),
          reviewedOn: a.on } : x) });
    }
    case "retention-note": return ok(s, { retentionNotes: {
      ...s.retentionNotes, [a.employeeId]: a.note } });
    case "esg-distance": return ok(s, { distances: s.distances.map((x) =>
      x.area === a.area ? { ...x, km: a.km, source: a.source } : x) });
    case "esg-factor": return ok(s, { factor: a.factor });
    case "alumni-consent": return ok(s, { alumni: [...s.alumni.filter(
      (x) => x.id !== a.alumnus.id), a.alumnus] });
    case "alumni-withdraw": return ok(s, { alumni: s.alumni.map((x) =>
      x.id === a.id && x.consent !== null ? { ...x, consent: { ...x.consent,
        withdrawnOn: a.on } } : x) });
    case "room-add": return ok(s, { roomDocs: [...s.roomDocs, a.doc] });
    case "room-link": return ok(s, { roomLinks: [...s.roomLinks, a.link] });
    case "room-revoke": return ok(s, { roomLinks: s.roomLinks.map((l) =>
      l.id === a.id ? { ...l, revoked: true } : l) });
    case "room-open": {
      const link = s.roomLinks.find((l) => l.token === a.token);
      const internal = a.token === "internal";
      const out = internal ? "ok" : openOutcome(link, a.docId, a.now);
      return ok(s, { seq: s.seq + 1, roomLog: [...s.roomLog, {
        id: `lg-${String(s.seq)}`, at: a.now, docId: a.docId,
        linkLabel: internal ? "Internal" : link?.label ?? "Unknown link",
        outcome: out }] });
    }
  }
}

function reduceKnowledge(s: IntelState,
  a: Extract<Action, { type: "knowledge" }>): IntelState {
  const r = a.rec;
  if (r.consentOn === "") return refuse(s, "Agree to the consent line " +
    "first.");
  const text = Object.entries(r.answers).filter(([, v]) => v.trim() !== "")
    .map(([k, v]) => `${k}: ${v.trim()}`).join("\n");
  if (text === "" && r.voice === null) {
    return refuse(s, "Answer at least one question or add a voice note.");
  }
  const months = s.settings.retentionMonths;
  const entry: WikiEntry = { id: `wk-${r.employeeId}`, title: a.title,
    role: a.role, department: a.department, writtenOn: r.writtenOn, text,
    voiceNote: r.voice === null ? null : `${r.voice.name} ` +
      `(${(r.voice.size / 1024).toFixed(0)} KB, ${r.voice.seconds} s)`,
    employeeId: r.employeeId, managerId: a.managerId,
    successorId: r.successorId, expiresOn: addMonths(r.writtenOn, months) };
  return ok(s, { knowledge: { ...s.knowledge, [r.employeeId]: r },
    wiki: [...s.wiki.filter((w) => w.id !== entry.id), entry] });
}

/* Dates by string: the demo is a calendar, not a clock. */
function addIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function addMonths(iso: string, months: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

export const intelStore = createStore<IntelState>(initialState);

export const act = (a: Action): void =>
  intelStore.set(reduce(intelStore.get(), a));

/** True when the module is on in this tenant. */
export const moduleOn = (id: ModuleId): boolean =>
  intelStore.get().settings.flags[id];
