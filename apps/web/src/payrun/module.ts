import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as PAYRUN_AREAS } from "./areas";
import { runFlowAudit } from "./flow/audit";
import { FLOW_INITIAL, type RunFlowSlice } from "./flow/model";
import {
  RUNFLOW_TYPES,
  reduceRunFlow,
  type RunFlowAction,
} from "./flow/state";
import { runFlowNotes, runFlowTasks } from "./flow/work";

declare module "../demo/state" {
  interface SectionMap { "pay-run": true }
  interface DemoState extends RunFlowSlice {}
  interface ActionMap { runFlow: RunFlowAction }
}

const TYPES = Object.fromEntries(RUNFLOW_TYPES.map((t) => [t, true])) as
  Record<RunFlowAction["type"], true>;

/**
 * The pay run: its four steps (the screens), the sign-off chain from
 * Setup, and the pay file's life from issue to close (flow/, LEDGER
 * 24bf). The slice holds only what the demo's data cannot: the Finance
 * check, the file, where it went, the result and the close.
 */
export default defineModule({
  id: "payrun",
  sections: ["pay-run"],
  slices: () => [
    slice<RunFlowAction>({ id: "payrun", initial: FLOW_INITIAL,
      types: TYPES, reduce: reduceRunFlow }),
  ],
  areas: () => [{ group: "payrun", areas: PAYRUN_AREAS }],
  audit: () => [
    audit<RunFlowAction>(TYPES, (a, c) => runFlowAudit(a, c)),
  ],
  notes: () => [
    { id: "payrun", place: "main",
      provide: (d, s) => runFlowNotes(d, s) },
  ],
  tasks: () => [
    { id: "payrun", provide: (d, s) => runFlowTasks(d, s) },
  ],
});
