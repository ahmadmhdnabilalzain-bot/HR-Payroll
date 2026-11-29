import { defineModule, slice } from "../../kernel/define";
import {
  CHECKS_INITIAL,
  type ChecksAction,
  type ChecksSlice,
  reduceChecks,
} from "../../demo/checks-state";
import { AREAS as CHECKS_AREAS } from "../../nav/areas/checks";

declare module "../../demo/state" {
  interface DemoState extends ChecksSlice {}
  interface ActionMap { checks: ChecksAction }
}

export default defineModule({
  id: "reports-checks",
  slices: () => [
    slice<ChecksAction>({ id: "checks", initial: CHECKS_INITIAL,
      types: {
        "check-mark": true, "check-unmark": true, "view-remove": true,
        "view-save": true,
      },
      reduce: reduceChecks }),
  ],
  areas: () => [{ group: "checks", areas: CHECKS_AREAS }],
});
