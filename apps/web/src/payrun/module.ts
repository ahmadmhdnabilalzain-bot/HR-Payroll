import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as PAYRUN_AREAS } from "./areas";
import { payCorrAudit } from "./corr/audit";
import { CORR_INITIAL, type PayCorrSlice } from "./corr/model";
import {
  PAYCORR_TYPES,
  reducePayCorr,
  type PayCorrAction,
} from "./corr/state";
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
  interface DemoState extends RunFlowSlice, PayCorrSlice {}
  interface ActionMap { runFlow: RunFlowAction; payCorr: PayCorrAction }
}

const TYPES = Object.fromEntries(RUNFLOW_TYPES.map((t) => [t, true])) as
  Record<RunFlowAction["type"], true>;

const CORR_TYPES = Object.fromEntries(PAYCORR_TYPES.map((t) => [t, true])) as
  Record<PayCorrAction["type"], true>;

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
    slice<PayCorrAction>({ id: "payrun-corrections", initial: CORR_INITIAL,
      types: CORR_TYPES, reduce: reducePayCorr }),
  ],
  areas: () => [{ group: "payrun", areas: PAYRUN_AREAS }],
  audit: () => [
    audit<RunFlowAction>(TYPES, (a, c) => runFlowAudit(a, c)),
    audit<PayCorrAction>(CORR_TYPES, (a, c) => payCorrAudit(a, c)),
  ],
  notes: () => [
    { id: "payrun", place: "main",
      provide: (d, s) => runFlowNotes(d, s) },
  ],
  tasks: () => [
    { id: "payrun", provide: (d, s) => runFlowTasks(d, s) },
  ],
});
