import { defineModule, slice } from "../kernel/define";
import { AREAS as SECOND_STEP_AREAS } from "../nav/areas/second-step";
import { secondStepAudit } from "./audit";
import {
  reduceSecondStep,
  SECOND_STEP_INITIAL,
  type SecondStepAction,
  type SecondStepSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends SecondStepSlice {}
  interface ActionMap { secondStep: SecondStepAction }
  interface SectionMap { "second-step": true }
}

/**
 * SEC-005, the second step: re-enter a code before a sensitive action.
 * Off by default. Owns the section `#/second-step`.
 */
export default defineModule({
  id: "second-step",
  sections: ["second-step"],
  slices: () => [
    slice<SecondStepAction>({ id: "second-step",
      initial: SECOND_STEP_INITIAL,
      types: { "second-step-config": true, "second-step-record": true,
        "second-step-tick": true },
      reduce: reduceSecondStep }),
  ],
  areas: () => [{ group: "second-step", areas: SECOND_STEP_AREAS }],
  audit: () => [secondStepAudit()],
});
