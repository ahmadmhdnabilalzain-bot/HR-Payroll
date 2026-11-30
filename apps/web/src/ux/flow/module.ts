// NEEDS NATIVE REVIEW: the Arabic words are authored by Claude.
import { audit, defineModule, slice } from "../../kernel/define";
import {
  FLOW_ACTIONS,
  FLOW_INITIAL,
  flowAudit,
  reduceFlow,
  type FlowAction,
  type FlowSlice,
} from "./sample";

declare module "../../demo/state" {
  interface DemoState extends FlowSlice {}
  interface ActionMap { uxflow: FlowAction }
}

const TYPES = Object.fromEntries(FLOW_ACTIONS.map((t) => [t, true])) as
  Record<FlowAction["type"], true>;

/**
 * Flow helpers (LEDGER 24n, U24): the sample-data switch for empty
 * screens. It holds only which screens show sample rows; the rows are
 * fixed fictional words, so nothing here touches a record, a pay run
 * or a headline figure. It adds no screen, no area and no count.
 */
export default defineModule({
  id: "uxflow",
  slices: () => [
    slice<FlowAction>({ id: "uxflow", initial: FLOW_INITIAL,
      types: TYPES, reduce: reduceFlow }),
  ],
  audit: () => [audit<FlowAction>(TYPES, (a, c) => flowAudit(a, c))],
});
