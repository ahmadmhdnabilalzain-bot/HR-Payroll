import {
  CONN_INITIAL,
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
export type ConnAction = { type: "conn-log"; event: ConnDraftEvent };

export const CONN_ACTIONS = ["conn-log"] as const;

/** Why a step may not be added, or null when it may. */
export function whyNot(log: readonly ConnEvent[], e: ConnDraftEvent)
  : Why | null {
  return e.kind === "map" ? whyNotMap(log, e.connector, e.ours, e.client)
    : whyNotRun(e);
}

export { CONN_INITIAL };

export function reduceConn<S extends ConnSlice>(s: S, a: ConnAction): S {
  if (whyNot(s.connLog, a.event) !== null) return s;
  return { ...s, connLog: [...s.connLog,
    { ...a.event, seq: s.nextConn } as ConnEvent],
  nextConn: s.nextConn + 1 };
}
