import { channelOf, messageReference } from "@payroll/engine";
import {
  MSG_INITIAL,
  queuedOf,
  settingOf,
  type MsgDraftEvent,
  type MsgEvent,
  type MsgSlice,
  type SettleResult,
} from "./model";
import { whyNot } from "./rules";

/**
 * The reducer for the messaging log. It is only ever added to. A
 * refusal returns the state as it was, so no audit line is written for
 * it. A send takes its reference from the log's own count, and a status
 * read settles every queued delivery by the Demo channel's rule: no
 * clock and no randomness, the time is the demo's, passed in.
 */
export type MsgAction = { type: "msg-log"; event: MsgDraftEvent };

export const MSG_ACTIONS = ["msg-log"] as const;

export { MSG_INITIAL };

/** The status of every queued delivery, by the setting's channel. */
function settle(log: readonly MsgEvent[]): SettleResult[] {
  const ch = channelOf(settingOf(log));
  const out: SettleResult[] = [];
  for (const q of queuedOf(log)) {
    const p = ch.prepare({ kind: q.mkind, to: q.to, params: q.params,
      seq: Number(q.ref.slice(4)) });
    if (!p.ok) {
      out.push({ ref: q.ref, state: "failed", reason: "not-connected" });
      continue;
    }
    const st = ch.status(ch.send(p.prepared), p.prepared);
    out.push({ ref: q.ref, state: st.state, reason: st.reason });
  }
  return out;
}

export function reduceMsg<S extends MsgSlice>(s: S, a: MsgAction): S {
  if (whyNot(s.msgLog, a.event, s.nextMsg) !== null) return s;
  const e = a.event;
  const ev = e.kind === "send"
    ? { ...e, ref: messageReference(s.nextMsg) }
    : e.kind === "settle" ? { ...e, results: settle(s.msgLog) } : e;
  return { ...s, msgLog: [...s.msgLog, { ...ev, seq: s.nextMsg } as MsgEvent],
    nextMsg: s.nextMsg + 1 };
}
