import { audit, defineModule, slice } from "../kernel/define";
import { verifyLinkAudit } from "./audit";
import { AREAS } from "./areas";
import {
  reduceVerifyLink,
  VERIFYLINK_INITIAL,
  VERIFYLINK_TYPES,
  type VerifyLinkAction,
  type VerifyLinkSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends VerifyLinkSlice {}
  interface ActionMap { verifyorders: VerifyLinkAction }
  interface SectionMap { "verify-orders": true }
}

/**
 * Background-check orders behind the "Background check provider link"
 * hiring extra (hireOn.verifylink, OFF by default). HR only: consent,
 * checks, documents, a labelled Demo connector, the result by the demo
 * clock, and HR's decision. No live provider call.
 */
export default defineModule({
  id: "verifyorders",
  title: "Background check orders",
  sections: ["verify-orders"],
  slices: () => [
    slice<VerifyLinkAction>({ id: "verifyorders",
      initial: VERIFYLINK_INITIAL, types: VERIFYLINK_TYPES,
      reduce: reduceVerifyLink }),
  ],
  areas: () => [{ group: "verifyorders", areas: AREAS }],
  audit: () => [audit<VerifyLinkAction>(VERIFYLINK_TYPES,
    (a, c) => verifyLinkAudit(a, c))],
});
