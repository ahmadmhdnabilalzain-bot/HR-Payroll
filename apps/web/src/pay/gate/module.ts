import { defineModule, slice } from "../../kernel/define";
import {
  HOLD_INITIAL,
  type HoldAction,
  type HoldSlice,
  reduceHolds,
} from "./hold-state";

declare module "../../demo/state" {
  interface DemoState extends HoldSlice {}
  interface ActionMap { holds: HoldAction }
}

export default defineModule({
  id: "pay-gate",
  slices: () => [
    slice<HoldAction>({ id: "holds", initial: HOLD_INITIAL,
      types: {
        "salary-hold": true, "salary-release": true,
      },
      reduce: reduceHolds }),
  ],
});
