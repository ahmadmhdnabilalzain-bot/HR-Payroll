import { audit, defineModule, slice } from "../../kernel/define";
import {
  IP_INITIAL,
  type IpAction,
  type IpSlice,
  reduceIp,
} from "./ip-state";
import { ipAudit } from "./ip-audit";

declare module "../../demo/state" {
  interface DemoState extends IpSlice {}
  interface ActionMap { ip: IpAction }
}

export default defineModule({
  id: "setup-security-ip",
  slices: () => [
    slice<IpAction>({ id: "ip", initial: IP_INITIAL,
      types: {
        "ip-toggle": true, "ip-add": true, "ip-remove": true,
        "ip-save": true, "ip-discard": true,
      },
      reduce: reduceIp }),
  ],
  audit: () => [
    audit<IpAction>({
      "ip-toggle": true, "ip-add": true, "ip-remove": true,
      "ip-save": true, "ip-discard": true,
    }, (a, c) => ipAudit(a, c)),
  ],
});
