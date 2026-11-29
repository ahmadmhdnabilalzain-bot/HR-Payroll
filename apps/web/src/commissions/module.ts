import { z } from "zod";
import { audit, defineModule, slice } from "../kernel/define";
import { agentStatement } from "./resolve";
import { AREAS } from "./areas";
import { agentComAudit } from "./audit";
import {
  AGENTCOM_INITIAL,
  type AgentComAction,
  type AgentComSlice,
  reduceAgentCom,
} from "./state";
import { commissionTile } from "./tile";

declare module "../demo/state" {
  interface DemoState extends AgentComSlice {}
  interface ActionMap { agentcom: AgentComAction }
  interface SectionMap { commissions: true }
}
declare module "../item/href" {
  interface ItemKindMap { "agent-statement": true }
}
declare module "../item/types" {
  interface FixMap {
    commissions: { kind: "commissions"; id: string };
  }
}

const TYPES = {
  "agentcom-prepare": true, "agentcom-unprepare": true,
  "agentcom-decide": true, "agentcom-undecide": true,
  "agentcom-book": true, "agentcom-unbook": true,
  "agentcom-setting": true, "agentcom-setting-undo": true,
} as const;

/**
 * Agent and broker commission (insurer module). On by default for an
 * insurer (`sectors`), hidden for every other sector. It records what a
 * company owes its intermediaries under the plan it entered; it pays
 * nothing, states no rule of any regulator and models no tax (register
 * IN01, IP01, IP04). The one setting: the number of days after a policy's
 * start within which a cancellation gives its commission back.
 */
export default defineModule({
  id: "commissions",
  title: "Agent and broker commission",
  sectors: ["insurer"],
  settings: z.object({ clawbackWindowDays: z.number().int().positive()
    .optional() }),
  defaults: { insurer: { clawbackWindowDays: 60 } },
  sections: ["commissions"],
  itemKinds: ["agent-statement"],
  slices: () => [
    slice<AgentComAction>({ id: "agentcom", initial: AGENTCOM_INITIAL,
      types: TYPES, reduce: reduceAgentCom }),
  ],
  areas: () => [{ group: "commissions", areas: AREAS }],
  resolvers: () => ({ "agent-statement": agentStatement }),
  audit: () => [audit<AgentComAction>(TYPES, (a, c) =>
    agentComAudit(a, c))],
  tiles: () => [{ id: "commissions", boards: ["hr", "gm"],
    provide: (d, s) => commissionTile(d, s) }],
});
