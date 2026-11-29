import { audit, defineModule, slice } from "../../kernel/define";
import {
  IP_INITIAL,
  type IpAction,
  type IpSlice,
  reduceIp,
} from "../../demo/intel-pay-state";
import { ipAudit } from "./audit";
import { AREAS as INTEL_PAY_AREAS } from "../../nav/areas/intel-pay";

declare module "../../demo/state" {
  interface DemoState extends IpSlice {}
  interface ActionMap { ip: IpAction }
  interface SectionMap { "intel-pay": true }
}

export default defineModule({
  id: "intel-pay",
  sections: ["intel-pay"],
  slices: () => [
    slice<IpAction>({ id: "ip", initial: IP_INITIAL,
      types: {
        "ip-log": true, "ip-unlog": true,
      },
      reduce: reduceIp }),
  ],
  areas: () => [
    { group: "intel-pay", areas: INTEL_PAY_AREAS },
  ],
  audit: () => [
    audit<IpAction>({
      "ip-log": true, "ip-unlog": true,
    }, (a, c) =>
      ipAudit(a, c.s, c.d, c.make, c.who)),
  ],
});
