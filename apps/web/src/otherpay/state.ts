import { whyNotSign, whyNotUndo } from "../payrun/flow/chain";
import { bonusStatus, type BonusSlice } from "../demo/bonus-state";
import { clean } from "../payrun/flow/state";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import {
  rejectedLines,
  seatOfSession,
  type RunFlowSlice,
} from "../payrun/flow/model";
import {
  MAX_NOTE,
  blankSigns,
  stateOf,
  whyNotInput,
  type OtherInput,
  type OtherPayment,
  type OtherSlice,
} from "./model";

/**
 * The reducer for Other payments. A refusal returns the state as it
 * was, so no audit line is written for it. Nothing here moves money:
 * "paid" records that a person made the payment, with the reference
 * the institution gave.
 */
export type OtherAction =
  | { type: "op-save"; id: string; input: OtherInput; by: string;
    on: string }
  | { type: "op-send"; id: string; by: string; on: string }
  | { type: "op-sign"; id: string; by: string; on: string }
  | { type: "op-decline"; id: string; by: string; on: string;
    reason: string }
  | { type: "op-undo"; id: string; by: string }
  | { type: "op-paid"; id: string; by: string; on: string; ref: string };

export const OTHER_ACTIONS = ["op-save", "op-send", "op-sign",
  "op-decline", "op-undo", "op-paid"] as const;

type Host = OtherSlice & RunFlowSlice & BonusSlice & { role: string;
  readOnly: boolean; seatGrants: readonly string[] };

const put = <S extends Host>(s: S, items: OtherPayment[], seq?: number): S =>
  ({ ...s, otherPay: { ...s.otherPay, items, seq: seq ?? s.otherPay.seq } });

/** A signed-off bonus run is paid here, as an Other payment of type
 * bonus: one record per run, by HR or Finance, with the reference. */
function payRun<S extends Host>(s: S, id: string, by: string, on: string,
  ref: string): S {
  const run = s.bonusRuns.find((r) => r.id === id);
  if (run === undefined || bonusStatus(run) !== "signed" ||
    s.otherPay.runsPaid?.[id] !== undefined || ref.length < 2) return s;
  return { ...s, otherPay: { ...s.otherPay, runsPaid:
    { ...s.otherPay.runsPaid, [id]: { by, on, ref } } } };
}

const swap = (xs: OtherPayment[], id: string,
  f: (x: OtherPayment) => OtherPayment): OtherPayment[] =>
  xs.map((x) => x.id === id ? f(x) : x);

function tidy(i: OtherInput): OtherInput {
  return { ...i, note: clean(i.note, MAX_NOTE),
    runMonth: i.runMonth === null ? null : clean(i.runMonth, 7),
    payee: clean(i.payee, 40) };
}

export function reduceOther<S extends Host>(s: S, a: OtherAction): S {
  const { items, seq } = s.otherPay;
  const seat = seatOfSession(s);
  const mine = items.find((x) => x.id === a.id);
  switch (a.type) {
    case "op-save": {
      if (seat !== "hr") return s;
      const input = tidy(a.input);
      const rejected = rejectedLines(s.runFlow);
      if (a.id === "") {
        const id = `OP-${String(seq).padStart(4, "0")}`;
        if (whyNotInput(input, rejected, items, id,
          s.runFlow.file !== null) !== null) return s;
        const chain = s.runFlow.otherChain;
        return put(s, [...items, { ...input, id, chain,
          signs: blankSigns(chain), declined: null, paid: null, by: a.by,
          on: a.on }], seq + 1);
      }
      if (mine === undefined || stateOf(mine) !== "draft" ||
        whyNotInput(input, rejected, items, a.id,
          s.runFlow.file !== null) !== null) return s;
      return put(s, swap(items, a.id, (x) => ({ ...x, ...input })));
    }
    case "op-send": {
      if (seat !== "hr" || mine === undefined) return s;
      if (stateOf(mine) !== "draft") return s;
      const chain = s.runFlow.otherChain;
      const signs = blankSigns(chain);
      signs[0] = { by: a.by, on: a.on };
      return put(s, swap(items, a.id, (x) => ({ ...x, chain, signs })));
    }
    case "op-sign": {
      if (mine === undefined || stateOf(mine) !== "waiting") return s;
      const n = mine.signs.findIndex((x) => x === null);
      if (n < 1 || whyNotSign(mine.chain, mine.signs, n, a.by, seat) !==
        null) return s;
      return put(s, swap(items, a.id, (x) => ({ ...x, signs: x.signs
        .map((y, i) => i === n ? { by: a.by, on: a.on } : y) })));
    }
    case "op-decline": {
      if (mine === undefined || stateOf(mine) !== "waiting") return s;
      const n = mine.signs.findIndex((x) => x === null);
      // The one rule for a decline: no valid reason, no decline.
      if (!isDeclineReason(a.reason)) return s;
      const reason = cleanReason(a.reason);
      if (n < 1 || whyNotSign(mine.chain, mine.signs,
        n, a.by, seat) !== null) return s;
      return put(s, swap(items, a.id, (x) => ({ ...x, declined: { by: a.by,
        on: a.on, reason, step: n } })));
    }
    case "op-undo": {
      if (mine === undefined) return s;
      if (mine.declined !== null) {
        return mine.declined.by === a.by
          ? put(s, swap(items, a.id, (x) => ({ ...x, declined: null })))
          : s;
      }
      const last = mine.signs.reduce((n, x, i) => x === null ? n : i, -1);
      if (last < 0 || whyNotUndo(mine.signs, last, a.by,
        mine.paid !== null) !== null) return s;
      return put(s, swap(items, a.id, (x) => ({ ...x, signs: x.signs
        .map((y, i) => i === last ? null : y) })));
    }
    case "op-paid": {
      if (seat !== "hr" && seat !== "finance") return s;
      const ref = clean(a.ref, 80);
      if (mine === undefined) return payRun(s, a.id, a.by, a.on, ref);
      if (stateOf(mine) !== "signed-off" || ref.length < 2) return s;
      return put(s, swap(items, a.id, (x) => ({ ...x, paid: { by: a.by,
        on: a.on, ref } })));
    }
  }
}
