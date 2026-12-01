// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../../kernel/define";
import { AREAS } from "./areas";
import { competencyAudit } from "./audit";
import {
  COMPETENCY_INITIAL,
  type CompetencyAction,
  type CompetencySlice,
  reduceCompetency,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends CompetencySlice {}
  interface ActionMap { competency: CompetencyAction }
  interface SectionMap { "perf-competency": true }
}

const TYPES = { "comp-save": true, "comp-remove": true,
  "comp-assess": true } as const;

/**
 * The competency framework (build list row "Competency framework"). Off
 * until HR or the General manager switches it on in Performance extras;
 * its three areas are hidden by perf/switches/mirror.ts until then.
 */
export default defineModule({
  id: "perf-competency",
  title: "Competency framework",
  sections: ["perf-competency"],
  slices: () => [
    slice<CompetencyAction>({ id: "competency",
      initial: COMPETENCY_INITIAL, types: TYPES,
      reduce: reduceCompetency }),
  ],
  areas: () => [{ group: "perfcomp", areas: AREAS }],
  audit: () => [audit<CompetencyAction>(TYPES, (a, c) =>
    competencyAudit(a, c))],
});
