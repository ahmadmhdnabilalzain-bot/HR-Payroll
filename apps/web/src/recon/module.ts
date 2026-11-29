import { audit, defineModule, slice } from "../kernel/define";
import {
  RECON_INITIAL,
  type ReconAction,
  type ReconSlice,
  reduceRecon,
} from "../demo/recon-state";
import { AREAS as RECON_AREAS } from "../nav/areas/recon";
import { reconAudit } from "../demo/recon-audit";

declare module "../demo/state" {
  interface DemoState extends ReconSlice {}
  interface ActionMap { recon: ReconAction }
}

export default defineModule({
  id: "recon",
  slices: () => [
    slice<ReconAction>({ id: "recon", initial: RECON_INITIAL,
      types: {
        "recon-load": true, "recon-match": true, "recon-ready": true,
        "recon-resolve": true, "recon-rule-add": true,
        "recon-rule-remove": true, "recon-sign": true, "recon-unload": true,
        "recon-unmatch": true, "recon-unready": true,
        "recon-unresolve": true, "recon-unsign": true,
      },
      reduce: reduceRecon }),
  ],
  areas: () => [{ group: "recon", areas: RECON_AREAS }],
  audit: () => [
    audit<ReconAction>({
      "recon-load": true, "recon-match": true, "recon-ready": true,
      "recon-resolve": true, "recon-rule-add": true,
      "recon-rule-remove": true, "recon-sign": true, "recon-unload": true,
      "recon-unmatch": true, "recon-unready": true, "recon-unresolve": true,
      "recon-unsign": true,
    }, (a, c) =>
      reconAudit(a, c.d, c.make, c.who)),
  ],
});
