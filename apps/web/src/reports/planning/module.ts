import { defineModule, slice } from "../../kernel/define";
import {
  PLANNING_INITIAL,
  type PlanningAction,
  type PlanningSlice,
  reducePlanning,
} from "../../demo/planning-state";
import { AREAS as PLANNING_AREAS } from "../../nav/areas/planning";

declare module "../../demo/state" {
  interface DemoState extends PlanningSlice {}
  interface ActionMap { planning: PlanningAction }
}

export default defineModule({
  id: "reports-planning",
  slices: () => [
    slice<PlanningAction>({ id: "planning", initial: PLANNING_INITIAL,
      types: {
        "plan-set": true, "plan-signoff": true, "plan-unsign": true,
      },
      reduce: reducePlanning }),
  ],
  areas: () => [{ group: "planning", areas: PLANNING_AREAS }],
});
