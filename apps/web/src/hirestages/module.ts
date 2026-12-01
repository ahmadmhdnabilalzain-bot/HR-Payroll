// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { stagesAudit } from "./audit";
import {
  STAGES_INITIAL,
  STAGES_TYPES,
  reduceStages,
  type StagesAction,
  type StagesSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends StagesSlice {}
  interface ActionMap { hirestages: StagesAction }
  interface SectionMap { "hire-stages": true }
}

/**
 * Custom hiring stages (hiring extra `stages`): the stages and their
 * order per role's job-description template, each with its scorecard and
 * who decides. Off by default; the default pipeline is unchanged.
 */
export default defineModule({
  id: "hirestages",
  title: "Hiring stages",
  sections: ["hire-stages"],
  slices: () => [
    slice<StagesAction>({ id: "hirestages", initial: STAGES_INITIAL,
      types: STAGES_TYPES, reduce: reduceStages }),
  ],
  areas: () => [{ group: "hirestages", areas: AREAS }],
  audit: () => [audit<StagesAction>(STAGES_TYPES, (a, c) =>
    stagesAudit(a, c))],
});
