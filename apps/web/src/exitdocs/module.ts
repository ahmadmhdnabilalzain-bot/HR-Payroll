import { audit, defineModule, slice } from "../kernel/define";
import { exitDocAudit } from "./audit";
import {
  EXITDOC_INITIAL,
  type ExitDocAction,
  type ExitDocSlice,
  reduceExitDoc,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends ExitDocSlice {}
  interface ActionMap { exitdoc: ExitDocAction }
}

const TYPES = { "settle-doc-issue": true, "settle-doc-sign": true,
  "settle-doc-refuse": true, "settle-doc-withdraw": true,
  "settle-doc-undo": true } as const;

/**
 * The settlement document of the exit flow (24cd). It adds no screen
 * of its own: its panel is a tab on `Pay > Exit` and on
 * `Pay > Final settlements`, and it opens the cancellation step in the
 * leaver's checklist once the person has signed.
 */
export default defineModule({
  id: "exitdocs",
  slices: () => [
    slice<ExitDocAction>({ id: "exitdocs", initial: EXITDOC_INITIAL,
      types: TYPES, reduce: reduceExitDoc }),
  ],
  audit: () => [
    audit<ExitDocAction>(TYPES, (a, c) => exitDocAudit(a, c)),
  ],
});
