import { defineModule, slice } from "../kernel/define";
import { AREAS as EXP_AREAS } from "./areas";
import { expPolicyAudit } from "./audit";
import {
  EXPPOLICY_INITIAL,
  type ExpPolicyAction,
  type ExpPolicySlice,
  reduceExpPolicy,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends ExpPolicySlice {}
  interface ActionMap { exppolicy: ExpPolicyAction }
  interface SectionMap { exppolicy: true }
}

/**
 * Expense policy and reports (EXP-011): limits for each category and
 * grade, receipts above an amount, breaches flagged with an exception
 * action, and reports by person, category and cost centre. Live, with
 * neutral values (no limits) until HR or the General manager saves a
 * version in Setup. It owns the section `#/exppolicy`.
 */
export default defineModule({
  id: "exppolicy",
  sections: ["exppolicy"],
  slices: () => [
    slice<ExpPolicyAction>({ id: "exppolicy",
      initial: EXPPOLICY_INITIAL,
      types: { "exp-policy-save": true, "exp-policy-exception": true },
      reduce: reduceExpPolicy }),
  ],
  areas: () => [{ group: "exppolicy", areas: EXP_AREAS }],
  audit: () => [expPolicyAudit()],
});
