import {
  prepareNotice,
  type NcChannelId,
} from "@payroll/engine";
import type {
  NcDraft,
  NcEvent,
  NcHost,
  NcSettleResult,
  NcSlice,
} from "./model";
import { consentOf, dueOf, statusNow } from "./model";
import { holdFor, replyOutcome, whyNot } from "./rules";

/**
 * The reducer for the notice channels' log. It is only ever added to. A
 * refused step returns the state as it was (no audit line), except a
 * reply: a refused reply is logged with its code, and the leave chain
 * does not move. A status read settles every queued notice, and every
 * held notice that is due by the demo clock, by the Demo connector's
 * rule. No clock is read here: the time is the demo's, passed in.
 */
export type NcAction = { type: "nc-log"; event: NcDraft };

export const NC_ACTIONS = ["nc-log"] as const;

export const NC_INITIAL: NcSlice = { noticeChannels: { log: [], nextSeq: 1 } };

const CLIP = 20;

/** The status of every notice now due, as the log will record it. */
function settleResults(log: NcEvent[], now: string): NcSettleResult[] {
  return dueOf(log, now).map((d) => {
    const st = statusNow(d);
    return { ref: d.ev.ref, state: st.state, reason: st.reason };
  });
}

/** The draft as it is logged: the reference, the address on file, the
 * held stamp and the settled results are made here, never by a caller. */
function finish<S extends NcHost>(s: S, e: NcDraft, seq: number)
  : NcDraft | null {
  const log = s.noticeChannels.log;
  switch (e.kind) {
    case "send": {
      const c = consentOf(log, e.employee, e.channel as NcChannelId);
      const p = prepareNotice({ kind: e.mkind, channel: e.channel,
        to: c.address, params: e.params, seq });
      if (!p.ok) return null;
      return { ...e, ref: p.prepared.reference, to: c.address,
        held: holdFor(log, e.employee, e.on) };
    }
    case "settle":
      return { ...e, results: settleResults(log, e.on) };
    default:
      return e;
  }
}

export function reduceNc<S extends NcHost>(s: S, a: NcAction): S {
  const e = a.event;
  const log = s.noticeChannels.log;
  const seq = s.noticeChannels.nextSeq;
  if (e.kind === "reply") {
    const out = replyOutcome(s, e.employee, e.channel, e.text, e.on);
    const ev = { ...e, text: e.text.trim().slice(0, CLIP), seq,
      step: out.step, subject: out.subject, ref: out.ref, code: out.code,
    } as NcEvent;
    return { ...s, ...(out.leave === null ? {} : { leaveAdv: out.leave }),
      noticeChannels: { log: [...log, ev], nextSeq: seq + 1 } };
  }
  if (whyNot(s, e, seq) !== null) return s;
  const done = finish(s, e, seq);
  if (done === null) return s;
  return { ...s, noticeChannels: { log: [...log, { ...done, seq } as NcEvent],
    nextSeq: seq + 1 } };
}
