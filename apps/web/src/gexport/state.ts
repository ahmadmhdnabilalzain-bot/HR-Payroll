import {
  GEX_INITIAL,
  waitingChanges,
  whyNotAsk,
  whyNotDecide,
  whyNotExport,
  type GexDraftEvent,
  type GexEvent,
  type GexSlice,
  type Why,
} from "./model";

/**
 * The reducer for the export log. It is only ever added to: a change is
 * asked for, then signed or declined by a different person; an export
 * is written down once, whole. A refusal returns the state as it was,
 * so no audit line is written for it. Nothing here touches the ledger.
 */
export type GexAction = { type: "gex-log"; event: GexDraftEvent };

export const GEX_ACTIONS = ["gex-log"] as const;

/** Why a step may not be added, or null when it may. */
export function whyNot(log: readonly GexEvent[], e: GexDraftEvent)
  : Why | null {
  switch (e.kind) {
    case "ask": return whyNotAsk(log, e.change, e.reason);
    case "decide": return whyNotDecide(log, e.by, e.of, e.verdict, e.note);
    case "export": return whyNotExport(e);
  }
}

export { GEX_INITIAL, waitingChanges };

export function reduceGex<S extends GexSlice>(s: S, a: GexAction): S {
  if (whyNot(s.gexLog, a.event) !== null) return s;
  return { ...s, gexLog: [...s.gexLog,
    { ...a.event, seq: s.nextGex } as GexEvent], nextGex: s.nextGex + 1 };
}
