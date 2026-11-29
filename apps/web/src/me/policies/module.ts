import { defineModule, slice } from "../../kernel/define";
import {
  POLICIES_INITIAL,
  type PoliciesAction,
  type PoliciesSlice,
  reducePolicies,
} from "../../demo/policies-state";
import { AREAS as POLICIES_AREAS } from "../../nav/areas/policies";

declare module "../../demo/state" {
  interface DemoState extends PoliciesSlice {}
  interface ActionMap { policies: PoliciesAction }
}

export default defineModule({
  id: "me-policies",
  slices: () => [
    slice<PoliciesAction>({ id: "policies", initial: POLICIES_INITIAL,
      types: {
        "policy-ack": true, "policy-unack": true,
      },
      reduce: reducePolicies }),
  ],
  areas: () => [{ group: "policies", areas: POLICIES_AREAS }],
});
