import type { LetterKind } from "./data/papers-types";
import { cleanReason, isDeclineReason } from "./decline-reason";
import type { Role } from "./state";

/**
 * Decisions and new items on the People papers screens (staff
 * requests, letters, visa cases, warnings). One slice in the demo
 * store, like leave-state.ts: every decision names who, their role
 * and the demo's date, and has an undo.
 */
export interface PaperStep {
  /** The new status word key, e.g. "done", "declined", "issued". */
  status: string;
  /** The employee the acting role stands for. */
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
  /** The reason a decline was given with (a decline only). */
  reason?: string;
}

export interface NewRequest {
  id: string;
  kind: string;
  title: string;
  employeeId: string;
  note: string;
  raisedOn: string;
  by: string;
}

/** HR's reminder to the person whose signature is waiting. */
export interface PaperReminder { id: string; by: string; role: Role;
  on: string }

export interface PapersSlice {
  /** Record id (or "visa#stage") to the latest step taken on it. */
  steps: Record<string, PaperStep>;
  /** Reminders sent on waiting letters, oldest first. */
  /** Optional: absent in the start state, so the start state is the
   * same as before reminders existed. */
  letterReminders?: PaperReminder[];
  newRequests: NewRequest[];
  /** Counter for ids: made in the reducer, so StrictMode stays sound. */
  nextPaper: number;
}

export type PapersAction =
  | { type: "paper-step"; id: string; step: PaperStep }
  | { type: "paper-undo"; id: string }
  | { type: "paper-remind"; id: string; by: string; role: Role; on: string }
  /** A decline is recorded only with its reason (decline-reason.ts). */
  | { type: "paper-decline"; id: string; step: PaperStep }
  | { type: "request-new"; draft: Omit<NewRequest, "id"> };

export const PAPERS_INITIAL: PapersSlice = { steps: {},
  newRequests: [], nextPaper: 1 };

export function reducePapers<S extends PapersSlice>(s: S, a: PapersAction)
  : S {
  switch (a.type) {
    case "paper-step":
      // An issue is made once: a letter already issued is not issued
      // again (the store keeps the first issue and its date).
      if (a.step.status === "issued" && s.steps[a.id]?.status === "issued")
        return s;
      return { ...s, steps: { ...s.steps, [a.id]: a.step } };
    case "paper-remind":
      return { ...s, letterReminders: [...(s.letterReminders ?? []), {
        id: a.id, by: a.by, role: a.role, on: a.on }] };
    case "paper-decline":
      if (!isDeclineReason(a.step.reason)) return s;
      return { ...s, steps: { ...s.steps, [a.id]: { ...a.step,
        reason: cleanReason(a.step.reason) } } };
    case "paper-undo": {
      const { [a.id]: _gone, ...rest } = s.steps;
      return { ...s, steps: rest };
    }
    case "request-new":
      return { ...s, newRequests: [{ ...a.draft,
        id: `rq-new-${s.nextPaper}` }, ...s.newRequests],
      nextPaper: s.nextPaper + 1 };
  }
}
