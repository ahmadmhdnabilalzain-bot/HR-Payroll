/** STUB: the sched slice. The slice agent replaces this file. */
export interface SchedSlice { insSched: unknown[]; insSchedNext: number }
export const SCHED_INITIAL: SchedSlice = { insSched: [], insSchedNext: 1 };
export type SchedAction = { type: "insights-sched"; event: { kind: string;
  by: string; on: string } };
export const SCHED_ACTIONS = ["insights-sched"] as const;
export function reduceSched<S extends SchedSlice>(s: S, _a: SchedAction): S {
  return s;
}
