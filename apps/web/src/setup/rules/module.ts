import { defineModule, slice } from "../../kernel/define";
import {
  RULES_INITIAL,
  type RulesAction,
  type RulesSlice,
  reduceRules,
} from "./state";
import { AREAS as SETUP_RULES_AREAS } from "../../nav/areas/setup-rules";

declare module "../../demo/state" {
  interface DemoState extends RulesSlice {}
  interface ActionMap { rules: RulesAction }
}

export default defineModule({
  id: "setup-rules",
  slices: () => [
    slice<RulesAction>({ id: "rules", initial: RULES_INITIAL,
      types: {
        "rule-edit": true, "rule-undo": true, "setup-version": true,
      },
      reduce: reduceRules }),
  ],
  areas: () => [{ group: "setup-rules", areas: SETUP_RULES_AREAS }],
});
