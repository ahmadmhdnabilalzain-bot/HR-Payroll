import { defineModule, slice } from "../../kernel/define";
import {
  PRIOR_INITIAL,
  type PriorAction,
  type PriorSlice,
  reducePrior,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends PriorSlice {}
  interface ActionMap { prior: PriorAction }
}

export default defineModule({
  id: "pay-more",
  slices: () => [
    slice<PriorAction>({ id: "prior", initial: PRIOR_INITIAL,
      types: {
        "prior-add": true, "prior-check": true, "prior-uncheck": true,
        "prior-undo": true,
      },
      reduce: reducePrior }),
  ],
});
