import { whyNotSign, whyNotUndo } from "../payrun/flow/chain";
import { seatOfSession } from "../payrun/flow/model";
import { clean } from "../payrun/flow/state";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import {
  MAX_REASON,
  blankSigns,
  isOpen,
  limitOf,
  stateOf,
  whyNotPolicy,
  whyNotRequest,
  type LoanAsk,
  type LoanAskSlice,
  type LoanInput,
  type LoanPolicy,
} from "./model";

/**
 * The reducer for loan requests from the portal. A refusal returns the
 * state as it was, so no audit line is written for it. The limit is
 * worked out again here from the accrued gratuity the screen read (the
 * engine's figure) and the policy in force, so a request over it never
 * lands. The person asking is never one of the people who sign it.
 * Nothing here moves money.
 */
export type LoanAskAction =
  | { type: "lr-send"; input: LoanInput; accrued: number | null;
    openLoan: boolean; nextRun: string; by: string; on: string }
  | { type: "lr-sign"; id: string; by: string; on: string }
  | { type: "lr-decline"; id: string; by: string; on: string;
    reason: string }
  | { type: "lr-undo"; id: string; by: string }
  | { type: "lr-withdraw"; id: string; by: string; on: string }
  | { type: "lr-paid"; id: string; by: string; on: string; ref: string }
  | { type: "lr-policy"; policy: LoanPolicy; by: string; on: string };

export const LOANASK_ACTIONS = ["lr-send", "lr-sign", "lr-decline",
  "lr-undo", "lr-withdraw", "lr-paid", "lr-policy"] as const;

type Host = LoanAskSlice & { role: string; readOnly: boolean;
  seatGrants: readonly string[] };

const put = <S extends Host>(s: S, items: LoanAsk[], seq?: number): S =>
  ({ ...s, loanAsk: { ...s.loanAsk, items, seq: seq ?? s.loanAsk.seq } });

const swap = (xs: LoanAsk[], id: string, f: (x: LoanAsk) => LoanAsk)
  : LoanAsk[] => xs.map((x) => x.id === id ? f(x) : x);

export const idOf = (n: number): string =>
  `LR-${String(n).padStart(4, "0")}`;

function send<S extends Host>(s: S, a: Extract<LoanAskAction,
  { type: "lr-send" }>): S {
  const { items, seq, policy } = s.loanAsk;
  if (s.readOnly || s.role === "it") return s;
  const i: LoanInput = { ...a.input,
    reason: clean(a.input.reason, MAX_REASON) };
  if (i.employeeId === "" || i.employeeId !== a.by) return s;
  const { limit } = limitOf(policy, a.accrued);
  const openOne = items.some((x) => x.employeeId === i.employeeId &&
    isOpen(x, a.nextRun));
  if (whyNotRequest(i, policy, { limit, openOne,
    openLoan: a.openLoan }) !== null || limit === null) return s;
  return put(s, [...items, { ...i, id: idOf(seq), by: a.by, on: a.on,
    chain: policy.chain, accrued: a.accrued, limit,
    firstMonth: a.nextRun, signs: blankSigns(policy.chain),
    declined: null, withdrawn: null, paid: null }], seq + 1);
}

/** The step the person may take now, or -1. */
function stepFor(x: LoanAsk, by: string, seat: ReturnType<
  typeof seatOfSession>): number {
  if (stateOf(x) !== "waiting" || by === x.employeeId) return -1;
  const n = x.signs.findIndex((y) => y === null);
  return n < 0 || whyNotSign(x.chain, x.signs, n, by, seat) !== null
    ? -1 : n;
}

function undo<S extends Host>(s: S, x: LoanAsk, by: string): S {
  const items = s.loanAsk.items;
  if (x.paid !== null) return s;
  if (x.declined !== null) {
    return x.declined.by === by ? put(s, swap(items, x.id, (y) =>
      ({ ...y, declined: null }))) : s;
  }
  const last = x.signs.reduce((n, y, i) => y === null ? n : i, -1);
  if (last < 0 || whyNotUndo(x.signs, last, by, false) !== null) return s;
  return put(s, swap(items, x.id, (y) => ({ ...y, signs: y.signs
    .map((z, i) => i === last ? null : z) })));
}

export function reduceLoanAsk<S extends Host>(s: S, a: LoanAskAction): S {
  const items = s.loanAsk.items;
  const seat = seatOfSession(s);
  const x = "id" in a ? items.find((y) => y.id === a.id) : undefined;
  if (a.type === "lr-send") return send(s, a);
  if (a.type === "lr-policy") {
    if (seat !== "gm" || whyNotPolicy(a.policy) !== null) return s;
    return { ...s, loanAsk: { ...s.loanAsk, policy: a.policy,
      log: [...s.loanAsk.log, { by: a.by, on: a.on,
        seq: s.loanAsk.log.length + 1 }] } };
  }
  if (x === undefined) return s;
  switch (a.type) {
    case "lr-sign": {
      const n = stepFor(x, a.by, seat);
      return n < 0 ? s : put(s, swap(items, a.id, (y) => ({ ...y,
        signs: y.signs.map((z, i) => i === n ? { by: a.by, on: a.on }
          : z) })));
    }
    case "lr-decline": {
      const n = stepFor(x, a.by, seat);
      // The one rule for a decline: no valid reason, no decline.
      if (!isDeclineReason(a.reason)) return s;
      const reason = cleanReason(a.reason);
      return n < 0 ? s : put(s, swap(items, a.id,
        (y) => ({ ...y, declined: { by: a.by, on: a.on, reason,
          step: n } })));
    }
    case "lr-undo": return undo(s, x, a.by);
    case "lr-withdraw":
      return x.employeeId !== a.by || stateOf(x) !== "waiting" ? s
        : put(s, swap(items, a.id, (y) => ({ ...y,
          withdrawn: { by: a.by, on: a.on } })));
    case "lr-paid": {
      const ref = clean(a.ref, 80);
      if ((seat !== "hr" && seat !== "finance") ||
        stateOf(x) !== "signed-off" || ref.length < 2) return s;
      return put(s, swap(items, a.id, (y) => ({ ...y, paid: { by: a.by,
        on: a.on, ref } })));
    }
  }
}
