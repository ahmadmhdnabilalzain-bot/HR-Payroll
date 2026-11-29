import { defineModule, slice } from "../../kernel/define";
import {
  SAFETY_INITIAL,
  type SafetyAction,
  type SafetySlice,
  reduceSafety,
} from "../../demo/safety-state";
import { AREAS as PEOPLE_SAFETY_AREAS } from "../../nav/areas/people-safety";

declare module "../../demo/state" {
  interface DemoState extends SafetySlice {}
  interface ActionMap { safety: SafetyAction }
}

export default defineModule({
  id: "people-safety",
  slices: () => [
    slice<SafetyAction>({ id: "safety", initial: SAFETY_INITIAL,
      types: {
        "safety-mark": true, "safety-unmark": true,
      },
      reduce: reduceSafety }),
  ],
  areas: () => [{ group: "people-safety", areas: PEOPLE_SAFETY_AREAS }],
});
