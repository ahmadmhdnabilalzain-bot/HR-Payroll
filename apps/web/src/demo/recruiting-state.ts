import type { Fils } from "@payroll/engine";
import { isDeclineReason } from "./decline-reason";
import type { MoveStep, MovesSlice } from "./moves-state";
import type { Role } from "./state";

/**
 * Deeper recruiting: what was done during the demo, one slice in the
 * store. An append-only log: every step names who, their role and the
 * demo's date, and an undo is its own entry (the audit trail keeps
 * both). Views are folded from the log in `recruiting/log.ts`; this
 * file holds only the shapes and the reducer.
 *
 * A stage or an offer's status is also the old boards' value
 * (`stage:<candidate>`, `offer:<offer>`), so a step that carries
 * `couple` sets that one store too and the old screens never disagree.
 */

/** The old store's key, the value set, and what an undo puts back. */
export interface Couple {
  key: string;
  set: MoveStep;
  before: MoveStep | null;
}

export interface JobPost {
  title: string;
  summary: string;
  duties: string[];
  mustHave: string[];
  niceToHave: string[];
  /** Closing date (ISO) or "" for none. */
  closing: string;
  place: string;
}

/** How a requisition's ranking weighs each criterion (sum 100), and
 * the years that count as full marks. */
export interface RankWeights {
  skills: number;
  years: number;
  education: number;
  interview: number;
  targetYears: number;
}

export type RecSetting = "emiratisationTargetBps" | "keepMonths" |
  "poolMonths";

export type Decision = "shortlist" | "offer" | "decline" | "hold";

export type MessageKind = "acknowledge" | "invite" | "decline" | "offer" |
  "hold";

export type RecOp =
  | { kind: "post-save"; reqKey: string; post: JobPost }
  | { kind: "post-publish"; reqKey: string; on: boolean }
  | { kind: "setting"; key: RecSetting; value: number; before: number }
  | { kind: "cand-add"; reqKey: string; name: string; nationality: string;
    email: string; phone: string; source: string; cvFile: string;
    expectation: Fils; note: string; referrerId: string | null }
  | { kind: "cand-note"; candId: string; text: string }
  | { kind: "cand-doc"; candId: string; file: string }
  | { kind: "stage"; candId: string; from: string; to: string;
    reason: string; couple: Couple }
  | { kind: "interview-book"; candId: string; stageName: string;
    iso: string; time: string; panelIds: string[];
    /** A video-meeting link typed by a person (https only); the full
     * meeting scheduler is another module's, this is its seam. */
    meetingLink?: string | undefined;
    /** Tell the panel in the app (the slots screen does). */
    notify?: boolean | undefined }
  | { kind: "interview-link"; interviewId: string; link: string;
    before: string }
  | { kind: "cv-fields"; candId: string; years: number;
    skills: string[]; education: string }
  | { kind: "rank-weights"; reqKey: string; weights: RankWeights;
    before: RankWeights }
  | { kind: "interview-move"; interviewId: string; iso: string;
    time: string; fromIso: string; fromTime: string }
  | { kind: "interview-cancel"; interviewId: string }
  | { kind: "interview-held"; interviewId: string }
  | { kind: "score"; interviewId: string; interviewerId: string;
    ratings: Record<string, number>;
    recommendation: "yes" | "maybe" | "no"; comment: string }
  | { kind: "remind"; interviewId: string; toId: string; auto: boolean }
  | { kind: "decide"; candId: string; verdict: Decision; reason: string;
    draft: string }
  | { kind: "message"; candId: string; message: MessageKind; text: string }
  | { kind: "offer-new"; candId: string; grade: number; steps: number;
    startIso: string; probationMonths: number; noticeDays: number;
    basic: Fils; gross: Fils }
  | { kind: "offer-sign"; offerId: string; order: number;
    verdict: "signed" | "returned" | "declined"; name: string;
    comment: string; couple: Couple | null }
  | { kind: "offer-send"; offerId: string; couple: Couple | null }
  | { kind: "offer-answer"; offerId: string; answer: "accepted" |
    "declined"; reason: string; couple: Couple | null }
  | { kind: "handoff"; offerId: string }
  | { kind: "handoff-check"; offerId: string; item: string; done: boolean }
  | { kind: "pool"; candId: string; on: boolean; consent: string }
  | { kind: "erase"; candId: string; reason: string }
  | { kind: "undo"; of: number };

export interface RecEntry {
  seq: number;
  op: RecOp;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
}

export interface RecSlice {
  recLog: RecEntry[];
  /** Counter for ids and seq, made in the reducer (StrictMode safe). */
  nextRec: number;
}

export type RecAction = { type: "rec"; op: RecOp; by: string; role: Role;
  on: string };

export const REC_INITIAL: RecSlice = { recLog: [], nextRec: 1 };

/** The id a new record gets, from the entry's own number. */
export const recId = (prefix: string, seq: number): string =>
  `${prefix}-${seq}`;

function coupleOf(op: RecOp): Couple | null {
  switch (op.kind) {
    case "stage":
    case "offer-sign":
    case "offer-send":
    case "offer-answer": return op.couple;
    default: return null;
  }
}

export function reduceRec<S extends RecSlice & MovesSlice>(s: S,
  a: RecAction): S {
  // A decline is recorded only with its reason (decline-reason.ts).
  if (a.op.kind === "decide" && a.op.verdict === "decline" &&
    !isDeclineReason(a.op.reason)) return s;
  const n = s.nextRec;
  const entry: RecEntry = { seq: n, op: a.op, by: a.by, role: a.role,
    on: a.on };
  let moveSteps = s.moveSteps;
  if (a.op.kind === "undo") {
    const of = s.recLog.find((e) => e.seq === (a.op as { of: number }).of);
    if (of === undefined) return s;
    const c = coupleOf(of.op);
    if (c !== null) {
      const { [c.key]: _gone, ...rest } = moveSteps;
      moveSteps = c.before === null ? rest : { ...rest,
        [c.key]: c.before };
    }
  } else {
    const c = coupleOf(a.op);
    if (c !== null) moveSteps = { ...moveSteps, [c.key]: c.set };
  }
  return { ...s, moveSteps, recLog: [...s.recLog, entry],
    nextRec: n + 1 };
}
