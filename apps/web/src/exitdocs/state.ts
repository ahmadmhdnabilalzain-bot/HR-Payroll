import {
  DEFAULT_DAILY_DIVISOR,
  fils,
  noticeDaysAllowed,
  PROBATION_NOTICE_DAYS,
  type DueStatus,
  type ExitRoute,
  type Fils,
} from "@payroll/engine";
import type { DemoState } from "../demo/state";

/**
 * The settlement document (24cd, owner ruling 24cc). After a
 * resignation or an ending and the notice period, HR or PRO issues a
 * document that states the end-of-service pay, the leave cash-out and
 * every other due; the person signs it; only then does the cancellation
 * step open. One slice: the documents, each a snapshot of the figures
 * when it was issued (so what was signed is what stays on record), and
 * the sign-off or refusal made on it. A withdrawn document stays in the
 * list; the live one is the newest that is not withdrawn. The slice
 * also holds the company's settings for the documents and a person's
 * contract notice (owner answers 24ck).
 */
export type LineKind = "gratuity" | "leave" | "dues" | "route" | "note";

/** A line of the document. Words come from the catalogue by `id`. */
export interface SettleLine {
  id: string;
  kind: LineKind;
  /** The amount, or null where nothing is worked out. */
  amount: Fils | null;
  /** "note" carries no status word (it is information). */
  status: DueStatus;
  /** Which way the money goes: a line owed back is not in the total. */
  direction: "to-employee" | "from-employee" | "none";
  inTotal: boolean;
  /** HR's own words (other dues, a reason); otherwise empty. */
  text: string;
  basis: string;
}

/**
 * What HR and the company chose when the document was made, kept with
 * it so the same figures can be worked out again (to see whether it has
 * gone out of date) and so what the person signed can be explained.
 * Reasons are HR's words and stay on the document; the audit trail
 * carries none of them (it is read by roles that see no pay).
 */
export interface DocChoices {
  /** The wage month in days used for the allowance (owner 24ck). */
  dailyDivisor: number;
  /** The company's switch for taking the owed allowance (default on). */
  clientDeduct: boolean;
  /** HR removed the deduction for this case; the reason is required. */
  deductRemoved: boolean;
  deductReason: string;
  /** Days of notice pay HR added by hand on closure or insolvency. */
  hrNoticeDays: number;
  hrNoticeReason: string;
}

export const CHOICES_DEFAULT: DocChoices = { dailyDivisor:
  DEFAULT_DAILY_DIVISOR, clientDeduct: true, deductRemoved: false,
deductReason: "", hrNoticeDays: 0, hrNoticeReason: "" };

export interface SettleSign {
  /** The person who signed, or HR recording the signed copy. */
  by: string;
  on: string;
  /** "typed": the person signed here; "recorded": HR holds the copy. */
  method: "typed" | "recorded";
  /** The name as typed (the signer's own), or HR's note. */
  typed: string;
}

export interface SettleRefusal {
  by: string;
  on: string;
  reason: string;
}

export interface SettleDoc {
  id: string;
  /** "SD-2026-0001". */
  reference: string;
  employeeId: string;
  route: ExitRoute;
  issuedBy: string;
  issuedOn: string;
  /** As shown on the settlement ("27 October 2026"). */
  lastDay: string;
  payBy: string;
  noticeDays: number;
  /** Derived from the records at issue (24cm); null if not derivable. */
  noticeServedDays: number | null;
  choices: DocChoices;
  lines: SettleLine[];
  /** The total as issued: the settlement total plus the route's lines. */
  total: Fils;
  sign: SettleSign | null;
  refusal: SettleRefusal | null;
  withdrawn: boolean;
}

/** A line as plain data: the amount in fils as a decimal string. */
export type PlainLine = Omit<SettleLine, "amount"> & { amount: string | null };

/**
 * A document as plain data, amounts as decimal strings of fils: the form
 * the story's start holds (exitdocs/seed.ts), so the start state stays
 * JSON. The figures in it were worked out, never typed; `docOf` reads it
 * back as a document.
 */
export type PlainDoc = Omit<SettleDoc, "lines" | "total"> & {
  lines: PlainLine[];
  total: string;
};

/** A document as the state keeps it. */
export type StoredDoc = SettleDoc | PlainDoc;

/** The plain form of a document (amounts as strings). */
export function plainDoc(d: SettleDoc): PlainDoc {
  return { ...d, total: d.total.toString(), lines: d.lines.map((l) =>
    ({ ...l, amount: l.amount === null ? null : l.amount.toString() })) };
}

/** A stored document as a document: plain amounts become fils. */
export function docOf(d: StoredDoc): SettleDoc {
  if (typeof d.total !== "string") return d as SettleDoc;
  const p = d as PlainDoc;
  return { ...p, total: fils(BigInt(p.total)), lines: p.lines.map((l) =>
    ({ ...l, amount: l.amount === null ? null : fils(BigInt(l.amount)) })) };
}

/**
 * The company's settings for settlement documents (owner 24ck). The
 * notice default is a per-client setting, not a constant: a person's
 * contract may override it (`noticeOverrides`). Art 43(1) allows 30 to
 * 90 days. The 1/30 divisor is a stated assumption, since the law gives
 * none; the company may set another.
 */
export interface ExitPolicy {
  noticeDays: number;
  dailyDivisor: number;
  /** Take an allowance the employee owes from the settlement. */
  deductOwed: boolean;
}

export const EXIT_POLICY_INITIAL: ExitPolicy = { noticeDays: 40,
  dailyDivisor: DEFAULT_DAILY_DIVISOR, deductOwed: true };

/** The wage month: calendar months run 28 to 31 days. */
export const DIVISOR_MIN = 28;
export const DIVISOR_MAX = 31;

export interface ExitDocSlice {
  settleDocs: StoredDoc[];
  /** Counter for ids: made in the reducer (StrictMode safe). */
  nextSettleDoc: number;
  exitPolicy: ExitPolicy;
  /** A person's contract notice, by employee id (overrides the default). */
  noticeOverrides: Record<string, number>;
}

export type SettleDraft = Omit<SettleDoc, "id" | "reference" | "sign" |
  "refusal" | "withdrawn">;

export type ExitDocAction =
  | { type: "settle-doc-issue"; draft: SettleDraft }
  | { type: "settle-doc-sign"; id: string; sign: SettleSign }
  | { type: "settle-doc-refuse"; id: string; refusal: SettleRefusal }
  | { type: "settle-doc-withdraw"; id: string }
  | { type: "settle-doc-undo"; id: string }
  | { type: "exit-policy-set"; patch: Partial<ExitPolicy> }
  | { type: "exit-notice-set"; employeeId: string; days: number | null };

export const EXITDOC_INITIAL: ExitDocSlice = { settleDocs: [],
  nextSettleDoc: 1, exitPolicy: EXIT_POLICY_INITIAL, noticeOverrides: {} };

/** HR works the documents; the chairman's read-only board never does. */
const hrWorks = (s: Pick<DemoState, "role" | "readOnly">): boolean =>
  s.role === "hr" && !s.readOnly;

/** The policy as the reducer accepts it: a value out of range is left
 * as it was (Art 43(1) for the notice, a calendar month for the
 * divisor). */
export function policyAfter(p: ExitPolicy, patch: Partial<ExitPolicy>):
  ExitPolicy {
  const n = patch.noticeDays;
  const v = patch.dailyDivisor;
  return { noticeDays: n !== undefined && noticeDaysAllowed(n) ? n
    : p.noticeDays,
  dailyDivisor: v !== undefined && Number.isSafeInteger(v) &&
    v >= DIVISOR_MIN && v <= DIVISOR_MAX ? v : p.dailyDivisor,
  deductOwed: patch.deductOwed ?? p.deductOwed };
}

/** May this draft be issued? The notice figures follow DL Art 43(1)
 * (30 to 90 days) or Art 9 (14 days in probation); the days served
 * cannot be more than the period; a removed deduction or an added
 * notice line carries a reason. */
export function draftValid(d: SettleDraft): boolean {
  const probation = d.route === "probation";
  const period = probation ? PROBATION_NOTICE_DAYS : d.noticeDays;
  const periodOk = probation || d.route === "duty-breach" ||
    noticeDaysAllowed(d.noticeDays);
  const c = d.choices;
  const hrLineOk = c.hrNoticeDays === 0 ||
    ((d.route === "closure" || d.route === "insolvency") &&
      c.hrNoticeReason.trim() !== "" && Number.isSafeInteger(
        c.hrNoticeDays) && c.hrNoticeDays > 0 && c.hrNoticeDays <= period);
  const servedOk = d.noticeServedDays === null ||
    (Number.isSafeInteger(d.noticeServedDays) &&
      d.noticeServedDays >= 0 && d.noticeServedDays <= period);
  return periodOk && servedOk &&
    (!c.deductRemoved || c.deductReason.trim() !== "") && hrLineOk;
}

/** "SD-2026-0001" from the counter (the year is the demo's own). */
export const referenceOf = (issuedOn: string, n: number): string =>
  `SD-${issuedOn.slice(0, 4)}-${String(n).padStart(4, "0")}`;

/** The live document for a person: the newest not withdrawn. */
export function liveDoc(s: Pick<DemoState, "settleDocs">,
  employeeId: string): SettleDoc | null {
  const d = [...s.settleDocs].reverse().find((x) =>
    x.employeeId === employeeId && !x.withdrawn);
  return d === undefined ? null : docOf(d);
}

const open = (d: StoredDoc): boolean => d.sign === null && !d.withdrawn;

/**
 * Is the signed-in session the person themselves? The reducer cannot
 * read the people data, so it holds to what the session says: someone
 * signed in as one of the other staff (or a leaver) names themselves in
 * `meId`; the employee persona is the one session with no `meId`. HR,
 * the General manager, the line manager, the IT manager and the
 * chairman's board are never the leaver, whatever an action says.
 */
function isPerson(s: Pick<DemoState, "role" | "meId" | "readOnly">,
  personId: string): boolean {
  if (s.readOnly || s.role === "it") return false;
  return s.meId === null ? s.role === "employee" : s.meId === personId;
}

export function reduceExitDoc(s: DemoState, a: ExitDocAction): DemoState {
  const n = s.nextSettleDoc;
  const edit = (id: string, patch: Partial<Pick<SettleDoc, "sign" |
    "refusal" | "withdrawn">>): DemoState => ({ ...s, settleDocs:
    s.settleDocs.map((d) => d.id === id ? { ...d, ...patch } : d) });
  const doc = s.settleDocs.find((d) => d.id === ("id" in a ? a.id : ""));
  switch (a.type) {
    case "settle-doc-issue":
      // One live document at a time: withdraw it first to issue again.
      if (!hrWorks(s) || !draftValid(a.draft) ||
        liveDoc(s, a.draft.employeeId) !== null) return s;
      return { ...s, nextSettleDoc: n + 1, settleDocs: [...s.settleDocs,
        { ...a.draft, id: `sd-${n}`, reference: referenceOf(
          a.draft.issuedOn, n), sign: null, refusal: null,
        withdrawn: false }] };
    case "settle-doc-sign": {
      if (doc === undefined || !open(doc) || s.readOnly) return s;
      // The person signs their own document and nobody else's; HR
      // records a signed paper copy. The IT manager does neither.
      const own = a.sign.method === "typed" &&
        a.sign.by === doc.employeeId && isPerson(s, doc.employeeId);
      const recorded = a.sign.method === "recorded" && hrWorks(s);
      return !own && !recorded ? s
        : edit(doc.id, { sign: a.sign, refusal: null });
    }
    case "settle-doc-refuse":
      return doc === undefined || !open(doc) || !hrWorks(s) ? s
        : edit(doc.id, { refusal: a.refusal });
    case "settle-doc-withdraw":
      // A signed document is on record: it is taken back (undo) first.
      return doc === undefined || doc.sign !== null || doc.withdrawn ||
        !hrWorks(s) ? s : edit(doc.id, { withdrawn: true });
    case "settle-doc-undo": {
      // Takes back the last step: a signature, else a refusal, else the
      // issue itself (the document is withdrawn). The person may take
      // back their own signature; HR any step.
      if (doc === undefined || doc.withdrawn || s.readOnly) return s;
      const own = doc.sign?.method === "typed" &&
        isPerson(s, doc.employeeId);
      if (!hrWorks(s) && !own) return s;
      return edit(doc.id, doc.sign !== null ? { sign: null }
        : doc.refusal !== null ? { refusal: null } : { withdrawn: true });
    }
    case "exit-policy-set":
      return hrWorks(s) ? { ...s, exitPolicy:
        policyAfter(s.exitPolicy, a.patch) } : s;
    case "exit-notice-set": {
      if (!hrWorks(s)) return s;
      const rest = Object.fromEntries(Object.entries(s.noticeOverrides)
        .filter(([id]) => id !== a.employeeId));
      if (a.days === null) return { ...s, noticeOverrides: rest };
      return noticeDaysAllowed(a.days) ? { ...s, noticeOverrides:
        { ...rest, [a.employeeId]: a.days } } : s;
    }
  }
}
