import { whyNotSign, whyNotUndo } from "../payrun/flow/chain";
import { seatOfSession } from "../payrun/flow/model";
import { clean } from "../payrun/flow/state";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import {
  MAX_REASON,
  blankSigns,
  capOf,
  firstMonthOf,
  isOpen,
  stateOf,
  whyNotPolicy,
  whyNotRequest,
  type AdvInput,
  type AdvPolicy,
  type LeaveAdvSlice,
  type LeaveAdvance,
} from "./model";

/**
 * The reducer for leave salary in advance. A refusal returns the state
 * as it was, so no audit line is written for it. Nothing here moves
 * money: "paid" records that a person made the payment, with the
 * reference they were given. The person asking is never one of the
 * people who sign it.
 */
export type LeaveAdvAction =
  | { type: "la-send"; input: AdvInput; basic: number; openLoan: boolean;
    nextRun: string; by: string; on: string }
  | { type: "la-sign"; id: string; by: string; on: string }
  | { type: "la-decline"; id: string; by: string; on: string;
    reason: string }
  | { type: "la-undo"; id: string; by: string }
  | { type: "la-withdraw"; id: string; by: string; on: string }
  | { type: "la-paid"; id: string; by: string; on: string; ref: string }
  | { type: "la-policy"; policy: AdvPolicy; by: string; on: string };

export const LEAVEADV_ACTIONS = ["la-send", "la-sign", "la-decline",
  "la-undo", "la-withdraw", "la-paid", "la-policy"] as const;

type Host = LeaveAdvSlice & { role: string; readOnly: boolean;
  seatGrants: readonly string[] };

const put = <S extends Host>(s: S, items: LeaveAdvance[], seq?: number): S =>
  ({ ...s, leaveAdv: { ...s.leaveAdv, items,
    seq: seq ?? s.leaveAdv.seq } });

const swap = (xs: LeaveAdvance[], id: string,
  f: (x: LeaveAdvance) => LeaveAdvance): LeaveAdvance[] =>
  xs.map((x) => x.id === id ? f(x) : x);

export const idOf = (n: number): string =>
  `LA-${String(n).padStart(4, "0")}`;

export function reduceLeaveAdv<S extends Host>(s: S, a: LeaveAdvAction): S {
  const { items, seq, policy } = s.leaveAdv;
  const seat = seatOfSession(s);
  const mine = "id" in a ? items.find((x) => x.id === a.id) : undefined;
  switch (a.type) {
    case "la-send": {
      if (s.readOnly || s.role === "it") return s;
      const i: AdvInput = { ...a.input,
        reason: clean(a.input.reason, MAX_REASON) };
      if (i.employeeId === "" || i.employeeId !== a.by) return s;
      const cap = capOf(policy, a.basic);
      const open = items.filter((x) => x.employeeId === i.employeeId &&
        isOpen(x, a.nextRun));
      if (whyNotRequest(i, policy, { today: a.on.slice(0, 10), cap,
        openOne: open.length > 0, openLoan: a.openLoan,
        nextRun: a.nextRun }) !== null) return s;
      return put(s, [...items, { ...i, id: idOf(seq), by: a.by, on: a.on,
        chain: policy.chain, cap, signs: blankSigns(policy.chain),
        firstMonth: firstMonthOf(policy, i.to, a.nextRun), declined: null,
        withdrawn: null, paid: null }], seq + 1);
    }
    case "la-sign": {
      if (mine === undefined || stateOf(mine) !== "waiting") return s;
      const n = mine.signs.findIndex((x) => x === null);
      if (n < 0 || a.by === mine.employeeId || whyNotSign(mine.chain,
        mine.signs, n, a.by, seat) !== null) return s;
      return put(s, swap(items, a.id, (x) => ({ ...x, signs: x.signs
        .map((y, i) => i === n ? { by: a.by, on: a.on } : y) })));
    }
    case "la-decline": {
      if (mine === undefined || stateOf(mine) !== "waiting") return s;
      const n = mine.signs.findIndex((x) => x === null);
      // The one rule for a decline: no valid reason, no decline.
      if (!isDeclineReason(a.reason)) return s;
      const reason = cleanReason(a.reason);
      if (n < 0 || a.by === mine.employeeId ||
        whyNotSign(mine.chain, mine.signs, n, a.by, seat) !== null) {
        return s;
      }
      return put(s, swap(items, a.id, (x) => ({ ...x, declined: { by: a.by,
        on: a.on, reason, step: n } })));
    }
    case "la-undo": {
      if (mine === undefined || mine.paid !== null) return s;
      if (mine.declined !== null) {
        return mine.declined.by === a.by ? put(s, swap(items, a.id, (x) =>
          ({ ...x, declined: null }))) : s;
      }
      const last = mine.signs.reduce((n, x, i) => x === null ? n : i, -1);
      if (last < 0 || whyNotUndo(mine.signs, last, a.by, false) !== null) {
        return s;
      }
      return put(s, swap(items, a.id, (x) => ({ ...x, signs: x.signs
        .map((y, i) => i === last ? null : y) })));
    }
    case "la-withdraw": {
      if (mine === undefined || mine.employeeId !== a.by ||
        stateOf(mine) !== "waiting") return s;
      return put(s, swap(items, a.id, (x) => ({ ...x,
        withdrawn: { by: a.by, on: a.on } })));
    }
    case "la-paid": {
      if ((seat !== "hr" && seat !== "finance") || mine === undefined) {
        return s;
      }
      const ref = clean(a.ref, 80);
      if (stateOf(mine) !== "signed-off" || ref.length < 2) return s;
      return put(s, swap(items, a.id, (x) => ({ ...x, paid: { by: a.by,
        on: a.on, ref } })));
    }
    case "la-policy": {
      if (seat !== "gm" || whyNotPolicy(a.policy) !== null) return s;
      return { ...s, leaveAdv: { ...s.leaveAdv, policy: a.policy,
        log: [...s.leaveAdv.log, { by: a.by, on: a.on,
          seq: s.leaveAdv.log.length + 1 }] } };
    }
  }
}
