import type {
  ApprCycleSpec,
  ApprLateKind,
  ApprManagerForm,
  ApprSelfForm,
  ApprStageId,
} from "@payroll/demo-data";

/**
 * Appraisals as people work in them during the demo: the forms, the
 * calibration moves, the lock and the sign-off, acknowledgements,
 * reminders, notes and the proposals HR looked at. Their own slice of
 * the one store (state.tsx), every key and action starts with `appr`.
 * Ratings here are an overlay: the seeded results (wp2) never change.
 * Nothing here is an approval: proposals have their own list, so
 * "Waiting for a decision" does not move.
 */

export interface ApprSelfEntry { form: ApprSelfForm; sentOn: string | null }
export interface ApprMgrEntry { form: ApprManagerForm;
  sentOn: string | null }

export interface ApprMove { id: string; reviewId: string; from: number;
  to: number; reason: string; byId: string; on: string }

export interface ApprAck { kind: "ack" | "disagree"; note: string;
  on: string }

export interface ApprNoteRec { id: string; reviewId: string; byId: string;
  on: string; text: string }

export interface ApprReminder {
  id: string;
  cycleId: string;
  reviewId: string | null;
  kind: ApprLateKind | "manual" | "escalation";
  toId: string;
  /** A person's id, or "auto" for the rule. */
  byId: string;
  on: string;
}

export type ApprDecision = "task" | "declined";
export interface ApprProposalRec { key: string; decision: ApprDecision;
  byId: string; on: string }

export interface AppraisalSlice {
  apprSelf: Record<string, ApprSelfEntry>;
  apprMgr: Record<string, ApprMgrEntry>;
  apprMoves: ApprMove[];
  apprAcks: Record<string, ApprAck>;
  apprNotes: ApprNoteRec[];
  apprReminders: ApprReminder[];
  /** Cycle id to the stage a person opened. */
  apprStage: Record<string, ApprStageId>;
  /** Cycle id to the day its ratings were locked. */
  apprLocked: Record<string, string>;
  /** Cycle id to who signed off and shared, and the day. */
  apprSigned: Record<string, { byId: string; on: string }>;
  /** Cycles made or edited in the demo, by id. */
  apprCycles: Record<string, ApprCycleSpec>;
  /** Cycle id to template id to the share for goals (percent). */
  apprWeights: Record<string, Record<string, number>>;
  apprProposals: Record<string, ApprProposalRec>;
  /** The rule that sends reminders by itself is on. */
  apprAuto: boolean;
}

export type AppraisalAction =
  | { type: "appr-self-save"; reviewId: string; form: ApprSelfForm }
  | { type: "appr-self-send"; reviewId: string; form: ApprSelfForm;
    on: string }
  | { type: "appr-self-reopen"; reviewId: string }
  | { type: "appr-mgr-save"; reviewId: string; form: ApprManagerForm }
  | { type: "appr-mgr-send"; reviewId: string; form: ApprManagerForm;
    on: string }
  | { type: "appr-mgr-reopen"; reviewId: string }
  | { type: "appr-move"; move: ApprMove }
  | { type: "appr-move-undo"; id: string }
  | { type: "appr-lock"; cycleId: string; on: string }
  | { type: "appr-unlock"; cycleId: string }
  | { type: "appr-signoff"; cycleId: string; byId: string; on: string }
  | { type: "appr-signoff-undo"; cycleId: string }
  | { type: "appr-ack"; reviewId: string; ack: ApprAck }
  | { type: "appr-ack-undo"; reviewId: string }
  | { type: "appr-note"; note: ApprNoteRec }
  | { type: "appr-note-undo"; id: string }
  | { type: "appr-remind"; reminders: ApprReminder[] }
  | { type: "appr-remind-undo"; ids: string[] }
  | { type: "appr-stage"; cycleId: string; stage: ApprStageId }
  | { type: "appr-stage-undo"; cycleId: string }
  | { type: "appr-cycle-save"; spec: ApprCycleSpec }
  | { type: "appr-cycle-remove"; id: string }
  | { type: "appr-weight"; cycleId: string; templateId: string;
    goalsWeight: number }
  | { type: "appr-proposal"; rec: ApprProposalRec }
  | { type: "appr-proposal-undo"; key: string }
  | { type: "appr-auto"; on: boolean };

export const isAppraisalAction = (a: { type: string }):
  a is AppraisalAction => a.type.startsWith("appr-");

export const APPRAISAL_INITIAL: AppraisalSlice = { apprSelf: {},
  apprMgr: {}, apprMoves: [], apprAcks: {}, apprNotes: [],
  apprReminders: [], apprStage: {}, apprLocked: {}, apprSigned: {},
  apprCycles: {}, apprWeights: {}, apprProposals: {}, apprAuto: true };

function without<T>(r: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _gone, ...rest } = r;
  return rest;
}

export function reduceAppraisal<S extends AppraisalSlice>(s: S,
  a: AppraisalAction): S {
  switch (a.type) {
    case "appr-self-save": return { ...s, apprSelf: { ...s.apprSelf,
      [a.reviewId]: { form: a.form,
        sentOn: s.apprSelf[a.reviewId]?.sentOn ?? null } } };
    case "appr-self-send": return { ...s, apprSelf: { ...s.apprSelf,
      [a.reviewId]: { form: a.form, sentOn: a.on } } };
    case "appr-self-reopen": {
      const e = s.apprSelf[a.reviewId];
      return { ...s, apprSelf: { ...s.apprSelf, [a.reviewId]: {
        form: e?.form ?? { ratings: {}, comments: {}, achievements: "",
          wishes: "", training: [] }, sentOn: null } } };
    }
    case "appr-mgr-save": return { ...s, apprMgr: { ...s.apprMgr,
      [a.reviewId]: { form: a.form,
        sentOn: s.apprMgr[a.reviewId]?.sentOn ?? null } } };
    case "appr-mgr-send": return { ...s, apprMgr: { ...s.apprMgr,
      [a.reviewId]: { form: a.form, sentOn: a.on } } };
    case "appr-mgr-reopen": {
      const e = s.apprMgr[a.reviewId];
      return e === undefined ? { ...s, apprMgr: { ...s.apprMgr,
        [a.reviewId]: { form: { ratings: {}, rating: null, comment: "",
          notes: "" }, sentOn: null } } }
        : { ...s, apprMgr: { ...s.apprMgr,
          [a.reviewId]: { form: e.form, sentOn: null } } };
    }
    case "appr-move": return { ...s,
      apprMoves: [...s.apprMoves, a.move] };
    case "appr-move-undo": return { ...s,
      apprMoves: s.apprMoves.filter((m) => m.id !== a.id) };
    case "appr-lock": return { ...s, apprLocked: { ...s.apprLocked,
      [a.cycleId]: a.on }, apprStage: { ...s.apprStage,
      [a.cycleId]: "signoff" } };
    case "appr-unlock": return { ...s,
      apprLocked: without(s.apprLocked, a.cycleId),
      apprStage: { ...s.apprStage, [a.cycleId]: "calibration" } };
    case "appr-signoff": return { ...s, apprSigned: { ...s.apprSigned,
      [a.cycleId]: { byId: a.byId, on: a.on } },
    apprStage: { ...s.apprStage, [a.cycleId]: "shared" } };
    case "appr-signoff-undo": return { ...s,
      apprSigned: without(s.apprSigned, a.cycleId),
      apprStage: { ...s.apprStage, [a.cycleId]: "signoff" } };
    case "appr-ack": return { ...s, apprAcks: { ...s.apprAcks,
      [a.reviewId]: a.ack } };
    case "appr-ack-undo": return { ...s,
      apprAcks: without(s.apprAcks, a.reviewId) };
    case "appr-note": return { ...s, apprNotes: [...s.apprNotes, a.note] };
    case "appr-note-undo": return { ...s,
      apprNotes: s.apprNotes.filter((n) => n.id !== a.id) };
    case "appr-remind": return { ...s,
      apprReminders: [...s.apprReminders, ...a.reminders] };
    case "appr-remind-undo": return { ...s, apprReminders:
      s.apprReminders.filter((r) => !a.ids.includes(r.id)) };
    case "appr-stage": return { ...s, apprStage: { ...s.apprStage,
      [a.cycleId]: a.stage } };
    case "appr-stage-undo": return { ...s,
      apprStage: without(s.apprStage, a.cycleId) };
    case "appr-cycle-save": return { ...s, apprCycles: { ...s.apprCycles,
      [a.spec.id]: a.spec } };
    case "appr-cycle-remove": return { ...s,
      apprCycles: without(s.apprCycles, a.id) };
    case "appr-weight": return { ...s, apprWeights: { ...s.apprWeights,
      [a.cycleId]: { ...(s.apprWeights[a.cycleId] ?? {}),
        [a.templateId]: a.goalsWeight } } };
    case "appr-proposal": return { ...s, apprProposals: {
      ...s.apprProposals, [a.rec.key]: a.rec } };
    case "appr-proposal-undo": return { ...s,
      apprProposals: without(s.apprProposals, a.key) };
    case "appr-auto": return { ...s, apprAuto: a.on };
  }
}
