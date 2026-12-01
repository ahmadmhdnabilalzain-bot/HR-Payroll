import { defineModule, slice } from "../kernel/define";
import { AREAS as PRE_AREAS } from "./areas";
import { preboardingAudit } from "./audit";
import {
  PRE_INITIAL,
  type PreAction,
  type PreSlice,
  reducePre,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends PreSlice {}
  interface ActionMap { preboarding: PreAction }
  interface SectionMap { preboarding: true }
}

/**
 * Pre-boarding before day one (B3-P1). Off by default: HR switches it on
 * in the board. Owns the section `#/preboarding`.
 */
export default defineModule({
  id: "preboarding",
  title: "Pre-boarding",
  sections: ["preboarding"],
  slices: () => [
    slice<PreAction>({ id: "preboarding", initial: PRE_INITIAL,
      types: { "pre-start": true,
        "pre-upload": true, "pre-verify": true, "pre-reject": true,
        "pre-personal": true, "pre-sign": true, "pre-remind": true,
        "pre-revoke": true, "pre-dayone": true },
      reduce: reducePre }),
  ],
  areas: () => [{ group: "preboarding", areas: PRE_AREAS }],
  audit: () => [preboardingAudit()],
});
