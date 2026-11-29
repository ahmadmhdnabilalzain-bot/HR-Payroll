import { audit, defineModule, slice } from "../../kernel/define";
import {
  INTEL_INITIAL,
  type IntelAction,
  type IntelSlice,
  reduceIntel,
} from "../../demo/intel-state";
import { intelAudit } from "./audit";
import {
  AREAS as INTEL_WORKFORCE_AREAS,
} from "../../nav/areas/intel-workforce";

declare module "../../demo/state" {
  interface DemoState extends IntelSlice {}
  interface ActionMap { intel: IntelAction }
}

export default defineModule({
  id: "intel-workforce",
  slices: () => [
    slice<IntelAction>({ id: "intel", initial: INTEL_INITIAL,
      types: {
        "intel": true,
      },
      reduce: reduceIntel }),
  ],
  areas: () => [
    { group: "intel-workforce", areas: INTEL_WORKFORCE_AREAS },
  ],
  audit: () => [
    audit<IntelAction>({
      "intel": true,
    }, (a, c) =>
      intelAudit(a, c.s, c.make, c.who)),
  ],
});
