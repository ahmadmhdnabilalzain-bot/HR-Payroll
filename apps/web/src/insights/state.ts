import { INS_INITIAL, whyNot, type InsDraft, type InsEvent,
  type InsSlice } from "./model";

/**
 * The reducer of the insights log. It is only ever added to: an import,
 * a clear, a report taken. A refused step returns the state as it was,
 * so it writes no audit line. Nothing here reads or sends anything.
 */
export type InsAction = { type: "insights-log"; event: InsDraft & {
  by: string; on: string } };

export const INS_ACTIONS = ["insights-log"] as const;
export { INS_INITIAL };

export function reduceIns<S extends InsSlice>(s: S, a: InsAction): S {
  if (whyNot(s.insLog, a.event) !== null) return s;
  return { ...s, insLog: [...s.insLog,
    { ...a.event, seq: s.insNext } as InsEvent], insNext: s.insNext + 1 };
}
