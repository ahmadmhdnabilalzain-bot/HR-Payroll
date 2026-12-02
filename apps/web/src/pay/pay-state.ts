import type { Fils } from "@payroll/engine";
import type { Role } from "../demo/state";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";

/**
 * Pay requests and decisions made during the demo (WP6). They live in
 * the one demo store (state.tsx) beside the leave slice. Each request
 * carries its own approval id ("pay-ap-N"), so the checker's decision
 * goes through the shared `decide` / `undecide` actions and `decided`.
 */
export type PayRequestKind = "loan" | "advance" | "revision" |
  "correction" | "settlement";

export interface PayRequest {
  id: string;
  approvalId: string;
  kind: PayRequestKind;
  employeeId: string;
  /** The amount asked for, or the new monthly basic for a revision. */
  amount: Fils;
  /** Instalments, for a loan or an advance. */
  months: number | null;
  /** "November 2026": first deduction, month corrected or pay month. */
  month: string | null;
  /** ISO date a revision takes effect. */
  effective: string | null;
  reason: string;
  requestedOn: string;
  makerId: string;
  checkerId: string;
  withdrawn: boolean;
}

export type PayDraft = Omit<PayRequest, "id" | "approvalId" | "withdrawn">;

export type FineChoice = "bank" | "recover";

/** Who decided, and when. "recover" declines the company paying the
 * fine, so it is given with its reason (decline-reason.ts). */
export type FineDecision = { by: string; on: string } & ({ choice: "bank" }
  | { choice: "recover"; reason: string });

/** Other dues HR adds to a final settlement by hand (notice pay, a
 * deduction agreed, a bonus owed): an amount and its reason. */
export interface OtherDues {
  amount: Fils;
  reason: string;
  /** Employee id of the person who added them. */
  by: string;
}

/** What a notice is about: the pay line the sender is telling someone of. */
export type NoticeKind = "held-salary" | "fine" | "bonus" | "commission";

/**
 * A held salary, fine, bonus or commission sent to a named person with
 * a note (24aq): it reaches that person's bell and To-do. No amount is
 * kept in it; the href opens the record.
 */
export interface PayNotice {
  id: string;
  kind: NoticeKind;
  /** The pay line, in words (a name or a label, no amount). */
  subject: string;
  href: string;
  recipientId: string;
  note: string;
  by: string;
  role: Role;
  on: string;
  /** The recipient has opened it. */
  read: boolean;
}

export interface PaySlice {
  payRequests: PayRequest[];
  /** Sends of held pay lines to a named person (24aq). */
  payNotices: PayNotice[];
  /** Leaver's employee id to the other dues added to the settlement. */
  otherDues: Record<string, OtherDues>;
  /** Counter for ids: made in the reducer, so StrictMode stays sound. */
  nextPay: number;
  fineDecisions: Record<string, FineDecision>;
}

export type PayAction =
  | { type: "pay-request"; draft: PayDraft }
  | { type: "pay-notice-send"; notice: Omit<PayNotice, "id" | "read"> }
  | { type: "pay-notice-undo"; id: string }
  | { type: "pay-notice-read"; id: string }
  | { type: "pay-withdraw"; id: string }
  | { type: "pay-restore"; id: string }
  | { type: "fine-decide"; id: string; decision: FineDecision }
  | { type: "fine-undo"; id: string }
  | { type: "dues-set"; employeeId: string; dues: OtherDues }
  /** Undo puts back what was there before (none, or the old dues). */
  | { type: "dues-undo"; employeeId: string; previous: OtherDues | null };

export const PAY_INITIAL: PaySlice = { payRequests: [], payNotices: [],
  nextPay: 1,
  fineDecisions: {}, otherDues: {} };

export function reducePay<S extends PaySlice>(s: S, a: PayAction): S {
  switch (a.type) {
    case "pay-request": {
      const n = s.nextPay;
      const item: PayRequest = { ...a.draft, id: `pay-new-${n}`,
        approvalId: `pay-ap-${n}`, withdrawn: false };
      return { ...s, payRequests: [item, ...s.payRequests], nextPay: n + 1 };
    }
    case "pay-notice-send": {
      const n = s.nextPay;
      return { ...s, nextPay: n + 1, payNotices: [{ ...a.notice,
        id: `pay-note-${n}`, read: false }, ...s.payNotices] };
    }
    case "pay-notice-undo":
      return { ...s, payNotices: s.payNotices.filter((x) =>
        x.id !== a.id) };
    case "pay-notice-read":
      return { ...s, payNotices: s.payNotices.map((x) => x.id === a.id
        ? { ...x, read: true } : x) };
    case "pay-withdraw":
    case "pay-restore":
      return { ...s, payRequests: s.payRequests.map((r) => r.id === a.id
        ? { ...r, withdrawn: a.type === "pay-withdraw" } : r) };
    case "fine-decide": {
      // The one rule for a decline: no valid reason, no decline.
      const d = a.decision;
      if (d.choice === "recover" && !isDeclineReason(d.reason)) return s;
      const decision: FineDecision = d.choice === "recover"
        ? { ...d, reason: cleanReason(d.reason) } : d;
      return { ...s, fineDecisions: { ...s.fineDecisions,
        [a.id]: decision } };
    }
    case "fine-undo": {
      const { [a.id]: _gone, ...rest } = s.fineDecisions;
      return { ...s, fineDecisions: rest };
    }
    case "dues-set":
      return { ...s, otherDues: { ...s.otherDues,
        [a.employeeId]: a.dues } };
    case "dues-undo": {
      const { [a.employeeId]: _gone, ...rest } = s.otherDues;
      return { ...s, otherDues: a.previous === null ? rest
        : { ...rest, [a.employeeId]: a.previous } };
    }
  }
}
