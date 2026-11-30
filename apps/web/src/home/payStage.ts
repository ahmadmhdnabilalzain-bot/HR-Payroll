import type { DemoState } from "../demo/state";

/**
 * Where the salary file stands once the run is signed off, for the
 * sentences and steps that say so on Home and on the chairman's board:
 * signed (nothing issued yet), issued (the file exists), paid (HR marked
 * it paid, or its result is recorded). One reading of the run's own
 * state, so Home never says "the file is next" after it has gone.
 */
export type PayStage = "signed" | "issued" | "paid";

export function payStage(s: Pick<DemoState, "runFlow" | "ledgerLog">)
  : PayStage {
  if (s.ledgerLog.some((e) => e.kind === "paid") ||
    s.runFlow.result !== null) return "paid";
  return s.runFlow.file !== null ? "issued" : "signed";
}
