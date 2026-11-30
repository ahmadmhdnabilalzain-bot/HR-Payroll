import type {
  RecCandidate,
  RecInterview,
  RecScorecard,
} from "../demo/data/recruiting-types";
import type { CandidateStage } from "../demo/data/moves-types";
import type { DemoData } from "../demo/data/types";
import type {
  Decision,
  JobPost,
  MessageKind,
  RecEntry,
  RecSetting,
} from "../demo/recruiting-state";
import type { DemoState } from "../demo/state";
import { linkOf } from "./meeting";
import { defaultPost, type ReqView } from "./reqs";

/**
 * The recruiting log folded into what the screens show: candidates,
 * interviews, scorecards, reminders, posts and settings. Seeded data
 * from the package, then the session's own entries on top, minus any
 * entry that an undo took back. Pure.
 */

type S = Pick<DemoState, "recLog" | "moveSteps" | "hirePol">;

/** Entries still in force: not an undo, and not taken back. */
export function liveEntries(s: Pick<DemoState, "recLog">): RecEntry[] {
  const undone = new Set(s.recLog.flatMap((e) => e.op.kind === "undo"
    ? [e.op.of] : []));
  return s.recLog.filter((e) => e.op.kind !== "undo" &&
    !undone.has(e.seq));
}

export interface NoteRow { seq: number; text: string; by: string;
  on: string }
export interface DecisionRow { seq: number; verdict: Decision;
  reason: string; draft: string; by: string; on: string }
export interface MessageRow { seq: number; message: MessageKind;
  text: string; by: string; on: string }

export interface CandView extends RecCandidate {
  stageNow: CandidateStage;
  sinceIso: string;
  session: boolean;
  notes: NoteRow[];
  extraDocs: string[];
  decisions: DecisionRow[];
  messages: MessageRow[];
  poolNow: boolean;
  erased: boolean;
}

const CLOSED: readonly CandidateStage[] = ["rejected", "withdrawn",
  "hired"];
export const isClosed = (c: Pick<CandView, "stageNow">): boolean =>
  CLOSED.includes(c.stageNow);

const addMonths = (iso: string, months: number): string => {
  const m = Number(iso.slice(5, 7)) - 1 + months;
  return `${Number(iso.slice(0, 4)) + Math.floor(m / 12)}-` +
    `${String((m % 12) + 1).padStart(2, "0")}-${iso.slice(8)}`;
};

/** A setting HR owns: its latest value, else the default. */
export function settingOf(d: DemoData, s: Pick<DemoState, "recLog">,
  key: RecSetting): number {
  const last = liveEntries(s).filter((e) => e.op.kind === "setting" &&
    e.op.key === key).at(-1);
  if (last !== undefined && last.op.kind === "setting") {
    return last.op.value;
  }
  return d.recruiting.defaults[key === "emiratisationTargetBps"
    ? "emiratisationTargetBps" : key];
}

export function candViews(d: DemoData, s: S): CandView[] {
  const live = liveEntries(s);
  const keep = settingOf(d, s, "keepMonths");
  const made = live.flatMap((e): RecCandidate[] => e.op.kind !== "cand-add"
    ? [] : [{ id: `rcand-${e.seq}`, name: e.op.name,
      nationality: e.op.nationality, uaeNational: e.op.nationality === "AE",
      requisitionId: e.op.reqKey, stage: "applied", appliedIso: e.on,
      stageSinceIso: e.on, source: e.op.source as RecCandidate["source"],
      referrerId: e.op.referrerId, email: e.op.email, phone: e.op.phone,
      cvFile: e.op.cvFile, documents: e.op.cvFile === "" ? []
        : [e.op.cvFile], expectation: e.op.expectation, note: e.op.note,
      offerId: null, employeeId: null, consentNote: "Applied for a " +
        "specific role; the data is kept for recruiting for that role " +
        "only.", keepUntilIso: addMonths(e.on, keep), pool: false }]);
  const erased = new Set(live.flatMap((e) => e.op.kind === "erase"
    ? [e.op.candId] : []));
  return [...d.recruiting.candidates(), ...made].map((c): CandView => {
    const step = s.moveSteps[`stage:${c.id}`];
    const mine = live.filter((e) => "candId" in e.op &&
      e.op.candId === c.id);
    const pool = mine.filter((e) => e.op.kind === "pool").at(-1);
    return { ...c, session: c.id.startsWith("rcand-"),
      stageNow: step === undefined ? c.stage
        : step.value as CandidateStage,
      sinceIso: step === undefined ? c.stageSinceIso : step.on,
      notes: mine.flatMap((e): NoteRow[] => e.op.kind === "cand-note"
        ? [{ seq: e.seq, text: e.op.text, by: e.by, on: e.on }] : []),
      extraDocs: mine.flatMap((e) => e.op.kind === "cand-doc"
        ? [e.op.file] : []),
      decisions: mine.flatMap((e): DecisionRow[] =>
        e.op.kind === "decide" ? [{ seq: e.seq, verdict: e.op.verdict,
          reason: e.op.reason, draft: e.op.draft, by: e.by, on: e.on }]
          : []),
      messages: mine.flatMap((e): MessageRow[] => e.op.kind === "message"
        ? [{ seq: e.seq, message: e.op.message, text: e.op.text,
          by: e.by, on: e.on }] : []),
      poolNow: pool !== undefined && pool.op.kind === "pool"
        ? pool.op.on : c.pool,
      erased: erased.has(c.id) };
  }).filter((c) => !c.erased);
}

export interface CardView extends RecScorecard { seq: number }

export interface IntView extends Omit<RecInterview, "status"> {
  status: "booked" | "held" | "done" | "cancelled";
  seeded: boolean;
  rescheduled: number;
  heldOn: string | null;
  cards: CardView[];
  /** Panel members whose scorecard is not in. */
  missing: string[];
  /** The video-meeting link a person typed, or "" (see meeting.ts). */
  meetingLink: string;
}

export function intViews(d: DemoData, s: S): IntView[] {
  const live = liveEntries(s);
  const seeded = d.recruiting.interviews();
  const made = live.flatMap((e): RecInterview[] =>
    e.op.kind !== "interview-book" ? [] : [{ id: `rint-${e.seq}`,
      candidateId: e.op.candId, stageName: e.op.stageName, iso: e.op.iso,
      time: e.op.time, panelIds: e.op.panelIds, status: "booked",
      outcome: null }]);
  const cards: CardView[] = [...d.recruiting.scorecards().map((c, i) =>
    ({ ...c, seq: -1 - i })), ...live.flatMap((e): CardView[] =>
    e.op.kind !== "score" ? [] : [{ id: `rsc-${e.seq}`, seq: e.seq,
      interviewId: e.op.interviewId, interviewerId: e.op.interviewerId,
      ratings: e.op.ratings, recommendation: e.op.recommendation,
      comment: e.op.comment, onIso: e.on }])];
  return [...seeded, ...made].map((iv): IntView => {
    let { iso, time } = iv;
    let rescheduled = 0;
    let cancelled = false;
    let heldOn: string | null = iv.status === "awaiting" ? iv.iso : null;
    for (const e of live) {
      const o = e.op;
      if (o.kind === "interview-move" && o.interviewId === iv.id) {
        iso = o.iso;
        time = o.time;
        rescheduled += 1;
      }
      if (o.kind === "interview-cancel" && o.interviewId === iv.id) {
        cancelled = true;
      }
      if (o.kind === "interview-held" && o.interviewId === iv.id) {
        heldOn = e.on;
      }
    }
    const mine = new Map<string, CardView>();
    for (const c of cards) {
      if (c.interviewId === iv.id) mine.set(c.interviewerId, c);
    }
    const have = [...mine.values()];
    const missing = iv.panelIds.filter((p) => !mine.has(p));
    const held = heldOn !== null || iv.status === "done";
    const status = cancelled ? "cancelled" as const
      : !held ? "booked" as const
        : missing.length === 0 ? "done" as const : "held" as const;
    return { ...iv, iso, time, status, seeded: !iv.id.startsWith("rint-"),
      rescheduled, heldOn, cards: have, missing,
      meetingLink: linkOf(live, iv.id) };
  });
}

export interface ReminderView {
  id: string;
  interviewId: string;
  interviewerId: string;
  dueIso: string;
  overdue: boolean;
  /** Reminders sent: the automatic one on the due date, then by hand. */
  sent: number;
  lastSentIso: string | null;
  /** Made by a step in this session (so it reaches the inbox). */
  session: boolean;
}

export const remId = (interviewId: string, interviewerId: string): string =>
  `rem:${interviewId}:${interviewerId}`;

/** One reminder for each panel member whose scorecard is still due. */
export function reminders(d: DemoData, s: S): ReminderView[] {
  const live = liveEntries(s);
  const asOf = d.recruiting.defaults.feedbackDueDays;
  const today = d.hiring.asOf;
  return intViews(d, s).filter((iv) => iv.status === "held").flatMap((iv) =>
    iv.missing.map((p): ReminderView => {
      const base = iv.heldOn ?? iv.iso;
      const dueIso = d.hiring.addDays(base, asOf);
      const manual = live.filter((e) => e.op.kind === "remind" &&
        e.op.interviewId === iv.id && e.op.toId === p);
      const auto = dueIso <= today ? 1 : 0;
      return { id: remId(iv.id, p), interviewId: iv.id, interviewerId: p,
        dueIso, overdue: dueIso < today, sent: auto + manual.length,
        lastSentIso: manual.at(-1)?.on ?? (auto === 1 ? dueIso : null),
        session: !iv.seeded || live.some((e) => e.op.kind ===
          "interview-held" && e.op.interviewId === iv.id) };
    }));
}

/** The post for a requisition: HR's latest edit, else the built one. */
export function postOf(d: DemoData, s: S, r: ReqView): { post: JobPost;
  edited: boolean; published: boolean; publishedOn: string | null } {
  const live = liveEntries(s);
  const save = live.filter((e) => e.op.kind === "post-save" &&
    e.op.reqKey === r.key).at(-1);
  const pub = live.filter((e) => e.op.kind === "post-publish" &&
    e.op.reqKey === r.key).at(-1);
  const on = pub !== undefined && pub.op.kind === "post-publish"
    && pub.op.on;
  return { post: save !== undefined && save.op.kind === "post-save"
    ? save.op.post : defaultPost(d, r, s), edited: save !== undefined,
  published: on || (pub === undefined && r.requisition?.published === true),
  publishedOn: on && pub !== undefined ? pub.on : null };
}

/** Panel members booked for the same person at the same time. */
export const bookings = (d: DemoData, s: S): { personId: string;
  iso: string; time: string }[] => intViews(d, s)
  .filter((iv) => iv.status !== "cancelled" && iv.status !== "done")
  .flatMap((iv) => iv.panelIds.map((personId) => ({ personId,
    iso: iv.iso, time: iv.time })));

export const nameOf = (d: DemoData, id: string): string =>
  d.people.person(id)?.name.en ?? id;
