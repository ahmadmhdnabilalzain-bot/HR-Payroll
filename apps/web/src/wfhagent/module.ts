import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { wfhAgentAudit } from "./audit";
import {
  reduceWfhAgent,
  WFH_AGENT_INITIAL,
  type WfhAgentAction,
  type WfhAgentSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends WfhAgentSlice {}
  interface ActionMap { wfhAgent: WfhAgentAction }
  interface SectionMap { "wfh-agent": true }
}

const TYPES = { "wfha-consent": true, "wfha-withdraw": true,
  "wfha-start": true, "wfha-send": true, "wfha-pause": true,
  "wfha-resume": true, "wfha-stop": true, "wfha-history": true,
  "wfha-retention": true } as const;

/**
 * The work-from-home desktop agent (ATT-019, docs/specs/2026-11-30-
 * wfh-agent-protocol.md): consent, the indicator, pause with a reason,
 * the retention limit and the evidence per day, with a clearly
 * labelled Demo agent that speaks the shared protocol. It owns the
 * section `#/wfh-agent`. Its slice starts empty: the default story
 * has no samples until someone agrees and starts the Demo agent.
 */
export default defineModule({
  id: "wfhagent",
  sections: ["wfh-agent"],
  slices: () => [
    slice<WfhAgentAction>({ id: "wfhagent", initial: WFH_AGENT_INITIAL,
      types: TYPES, reduce: reduceWfhAgent }),
  ],
  areas: () => [{ group: "wfhagent", areas: AREAS }],
  audit: () => [audit<WfhAgentAction>(TYPES, (a, c) =>
    wfhAgentAudit(a, c))],
});
