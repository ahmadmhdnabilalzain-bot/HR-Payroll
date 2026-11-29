import { audit, defineModule, slice } from "../../kernel/define";
import {
  GOV_INITIAL,
  type GovAction,
  type GovSlice,
  reduceGov,
} from "./log";
import { govAudit } from "./audit";
import { govItem } from "./item";
import { AREAS as INTEL_AREAS } from "../../nav/areas/intel";

declare module "../../demo/state" {
  interface DemoState extends GovSlice {}
  interface ActionMap { gov: GovAction }
}
declare module "../../item/href" {
  interface ItemKindMap { "gov": true }
}
declare module "../../item/types" {
  interface FixMap { intel: { kind: "intel"; ref: string }; }
}

export default defineModule({
  id: "intel-governance",
  itemKinds: ["gov"],
  slices: () => [
    slice<GovAction>({ id: "gov", initial: GOV_INITIAL,
      types: {
        "gov-log": true, "gov-unlog": true,
      },
      reduce: reduceGov }),
  ],
  areas: () => [
    { group: "intel", areas: INTEL_AREAS },
  ],
  resolvers: () => ({
    gov: (c, id) => govItem(c, id),
  }),
  audit: () => [
    audit<GovAction>({
      "gov-log": true, "gov-unlog": true,
    }, (a, c) =>
      govAudit(a, c.s, c.d, c.make, c.who)),
  ],
});
