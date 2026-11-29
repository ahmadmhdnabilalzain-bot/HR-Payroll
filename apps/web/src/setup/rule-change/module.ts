import { defineModule, slice } from "../../kernel/define";
import {
  RULE_CHANGE_INITIAL,
  type RuleChangeAction,
  type RuleChangeSlice,
  reduceRuleChange,
} from "./state";
import { AREAS as RULE_CHANGE_AREAS } from "../../nav/areas/rule-change";

declare module "../../demo/state" {
  interface DemoState extends RuleChangeSlice {}
  interface ActionMap { "rule-change": RuleChangeAction }
}

export default defineModule({
  id: "setup-rule-change",
  slices: () => [
    slice<RuleChangeAction>({ id: "rule-change", initial: RULE_CHANGE_INITIAL,
      types: {
        "rule-change-step": true, "rule-change-undo": true,
      },
      reduce: reduceRuleChange }),
  ],
  areas: () => [{ group: "rule-change", areas: RULE_CHANGE_AREAS }],
});
