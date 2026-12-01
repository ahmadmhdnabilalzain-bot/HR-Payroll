import {
  CONN_INITIAL,
  sentKey,
  sentKeys,
  whyNotMap,
  whyNotRun,
  type ConnDraftEvent,
  type ConnEvent,
  type ConnSlice,
  type Why,
} from "./model";

/**
 * The reducer for the connector log. It is only ever added to; a
 * refused step returns the state as it was, so no audit line is written
 * for it. Nothing here touches the ledger.
 */
type RunDraft = Extract<ConnDraftEvent, { kind: "run" }>;

export type ConnAction =
  | { type: "conn-log"; event: ConnDraftEvent }
  | { type: "conn-retry"; of: number; event: ConnDraftEvent }
  | { type: "conn-send"; event: ConnDraftEvent };

export const CONN_ACTIONS = ["conn-log", "conn-retry", "conn-send"] as const;

/** A run that is new: its own rules, then the sent guard. */
function whyNotNew(log: readonly ConnEvent[], e: RunDraft): Why | null {
  const bad = whyNotRun(e);
  if (bad !== null) return bad;
  return e.what === "journal" && e.ok &&
    sentKeys(log).has(sentKey(e.connector, e.hash)) ? "already-sent" : null;
}

/** Why a step may not be added, or null when it may. */
export function whyNot(log: readonly ConnEvent[], e: ConnDraftEvent)
  : Why | null {
  if (e.kind === "map") return whyNotMap(log, e.connector, e.ours, e.client);
  return e.retryOf !== undefined ? "bad-run" : whyNotNew(log, e);
}

/**
 * Why a retry may not be added, or null when it may. The failed run must
 * be in the log, and the retry must re-run its connector, kind and file.
 * A period already recorded as done is refused: "already-sent" for a
 * journal, "bad-run" for a party check, which has nothing to send.
 */
export function whyNotRetry(log: readonly ConnEvent[], of: number,
  e: ConnDraftEvent): Why | null {
  const prev = log.find((x) => x.seq === of);
  if (prev === undefined || prev.kind !== "run" || e.kind !== "run")
    return "bad-run";
  if (e.connector !== prev.connector || e.what !== prev.what ||
    e.file !== prev.file) return "bad-run";
  const done = log.some((x) => x.kind === "run" && x.ok &&
    x.connector === prev.connector && x.file === prev.file);
  if (done) return prev.what === "journal" ? "already-sent" : "bad-run";
  return whyNotNew(log, e);
}

/**
 * Why a journal file may not be sent to the demo outbox, or null when it
 * may. Only a passing journal run is sent, once: the sent guard applies.
 */
export function whySend(log: readonly ConnEvent[], e: ConnDraftEvent)
  : Why | null {
  if (e.kind !== "run" || e.what !== "journal" || !e.ok ||
    e.retryOf !== undefined) return "bad-run";
  return whyNotNew(log, e);
}

const whyNotAction = (log: readonly ConnEvent[], a: ConnAction): Why | null =>
  a.type === "conn-retry" ? whyNotRetry(log, a.of, a.event)
    : a.type === "conn-send" ? whySend(log, a.event)
      : whyNot(log, a.event);

const eventOf = (a: ConnAction): ConnDraftEvent =>
  a.type === "conn-retry" ? { ...a.event, retryOf: a.of } as ConnDraftEvent
    : a.type === "conn-send" ? { ...a.event, sent: true } as ConnDraftEvent
      : a.event;

export { CONN_INITIAL };

export function reduceConn<S extends ConnSlice>(s: S, a: ConnAction): S {
  if (whyNotAction(s.connLog, a) !== null) return s;
  return { ...s, connLog: [...s.connLog,
    { ...eventOf(a), seq: s.nextConn } as ConnEvent],
  nextConn: s.nextConn + 1 };
}
