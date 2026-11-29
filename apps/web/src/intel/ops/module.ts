import { audit, defineModule, slice } from "../../kernel/define";
import {
  OPS_INITIAL,
  type OpsAction,
  type OpsSlice,
  reduceOps,
} from "../../demo/intel-ops-state";
import { opsAudit } from "./audit";
import { AREAS as INTEL_OPS_AREAS } from "../../nav/areas/intel-ops";

declare module "../../demo/state" {
  interface DemoState extends OpsSlice {}
  interface ActionMap { ops: OpsAction }
}

export default defineModule({
  id: "intel-ops",
  slices: () => [
    slice<OpsAction>({ id: "ops", initial: OPS_INITIAL,
      types: {
        "ops-log": true, "ops-unlog": true, "ops-set": true,
      },
      reduce: reduceOps }),
  ],
  areas: () => [
    { group: "intel-ops", areas: INTEL_OPS_AREAS },
  ],
  audit: () => [
    audit<OpsAction>({
      "ops-log": true, "ops-unlog": true, "ops-set": true,
    }, (a, c) =>
      opsAudit(a, c.s, c.d, c.make, c.who)),
  ],
});
