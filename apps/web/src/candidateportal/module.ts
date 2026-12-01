import { defineModule, slice } from "../kernel/define";
import {
  CAND_SWITCH_INITIAL,
  type CandSwitchAction,
  type CandSwitchSlice,
  candSwitchAudit,
  reduceCandSwitch,
} from "./switch";

declare module "../demo/state" {
  interface DemoState extends CandSwitchSlice {}
  interface ActionMap { candidate: CandSwitchAction }
  interface SectionMap { candidate: true }
}

/** Candidate portal (B3-P2). Off by default; its link pages open
 * outside the shell (see App.tsx). */
export default defineModule({
  id: "candidateportal",
  sections: ["candidate"],
  slices: () => [
    slice<CandSwitchAction>({ id: "candidate", initial: CAND_SWITCH_INITIAL,
      types: { "cand-settings": true }, reduce: reduceCandSwitch }),
  ],
  audit: () => [candSwitchAudit()],
});
