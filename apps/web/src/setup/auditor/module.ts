import { defineModule, slice } from "../../kernel/define";
import {
  AUDITOR_INITIAL,
  type AuditorAction,
  type AuditorSlice,
  reduceAuditor,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends AuditorSlice {}
  interface ActionMap { auditor: AuditorAction }
}

export default defineModule({
  id: "setup-auditor",
  slices: () => [
    slice<AuditorAction>({ id: "auditor", initial: AUDITOR_INITIAL,
      types: {
        "auditor-end": true, "auditor-end-date": true,
        "auditor-end-date-undo": true, "auditor-grant": true,
        "auditor-reinstate": true, "auditor-ungrant": true,
        "auditor-view": true,
      },
      reduce: reduceAuditor }),
  ],
});
