import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { jobBoardAudit } from "./audit";
import { JB_INITIAL, reduceJb, type JbAction, type JbSlice } from "./state";

declare module "../demo/state" {
  interface DemoState extends JbSlice {}
  interface ActionMap { jobboards: JbAction }
  interface SectionMap { "job-boards": true }
}

/**
 * Live job boards (Demo connectors): one posting for four labelled Demo
 * connectors, applications into the pipeline with the source recorded,
 * and a report per board. Off by default (the switch
 * `hireOn.boards`); every screen is inside HirePlusGate.
 */
export default defineModule({
  id: "jobboards",
  title: "Job boards (Demo connectors)",
  sections: ["job-boards"],
  slices: () => [
    slice<JbAction>({ id: "jobboards", initial: JB_INITIAL,
      types: { "jobboards": true }, reduce: reduceJb }),
  ],
  areas: () => [{ group: "jobboards", areas: AREAS }],
  audit: () => [audit<JbAction>({ "jobboards": true }, (a, c) =>
    jobBoardAudit(a, c))],
});
